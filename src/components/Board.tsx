import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { themeOptions } from '../data/themes';

export default function Board({ user, onSignOut }: { user: any; onSignOut: () => void }) {
  const [boardId, setBoardId] = useState<string | null>(null);
  const [boardTitle, setBoardTitle] = useState('My Scrapboard');
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState('');
  const [theme, setTheme] = useState('yellow');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const currentDrag = useRef<{ noteId: string; startX: number; startY: number; left: number; top: number } | null>(null);
  const titleSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveBoardTitle = useCallback(
    async (title: string) => {
      if (!boardId || !supabase) return;
      await supabase.from('boards').update({ title }).eq('id', boardId);
    },
    [boardId]
  );

  const boardName = useMemo(() => boardTitle || 'My Scrapboard', [boardTitle]);

  useEffect(() => {
    async function loadBoard() {
      if (!supabase) {
        setError('Supabase is not initialized.');
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data: boards, error: boardError } = await supabase
        .from('boards')
        .select('*')
        .eq('owner_id', user.id)
        .limit(1);

      if (boardError) {
        setError(boardError.message);
        setLoading(false);
        return;
      }

      let board = boards?.[0];
      if (!board) {
        const { data: created, error: createError } = await supabase
          .from('boards')
          .insert([{ owner_id: user.id, title: 'My Scrapboard' }])
          .select()
          .single();

        if (createError || !created) {
          setError(createError?.message ?? 'Unable to create board.');
          setLoading(false);
          return;
        }

        board = created;
      }

      setBoardId(board.id);
      setBoardTitle(board.title);
      await loadNotes(board.id);
      setLoading(false);
    }

    async function loadNotes(boardId: string) {
      if (!supabase) return;
      const { data, error: notesError } = await supabase
        .from('notes')
        .select('*')
        .eq('board_id', boardId)
        .eq('deleted_at', null);

      if (notesError) {
        setError(notesError.message);
        return;
      }

      setNotes(data ?? []);
    }

    loadBoard();
  }, [user.id]);


  const persistNote = async (patch: any) => {
    if (!boardId || !supabase) return null;
    const payload = { board_id: boardId, ...patch };
    if (!supabase) return null;
    const { data, error } = await supabase.from('notes').insert([payload]).select().single();

    if (error) {
      setError(error.message);
      return null;
    }

    return data;
  };

  const updateNote = async (noteId: string, patch: any) => {
    if (!supabase) return null;
    const { data, error } = await supabase.from('notes').update(patch).eq('id', noteId).select().single();
    if (error) {
      setError(error.message);
      return null;
    }
    return data;
  };

  const handleCreateNote = async () => {
    setError('');
    setStatus('Saving note…');

    if (!boardId) {
      setError('Board not ready yet.');
      setStatus('');
      return;
    }
    if (!supabase) {
      setError('Supabase is not initialized.');
      setStatus('');
      return;
    }

    if (!noteText.trim() && !imageFile) {
      setError('Add text or choose an image before saving.');
      setStatus('');
      return;
    }

    let imageUrl = null;
    if (imageFile) {
      if (imageFile.size > 10 * 1024 * 1024) {
        setError('Image files must be under 10 MB.');
        setStatus('');
        return;
      }

      const filePath = `${user.id}/${Date.now()}-${imageFile.name}`;
      const { error: uploadError } = await supabase.storage.from('images').upload(filePath, imageFile, {
        cacheControl: '3600',
        upsert: false
      });
      if (uploadError) {
        setError(uploadError.message);
        setStatus('');
        return;
      }
      imageUrl = supabase.storage.from('images').getPublicUrl(filePath).data.publicUrl;
    }

    const note = await persistNote({
      content: noteText || null,
      image_url: imageUrl,
      theme,
      x: 40,
      y: 40,
      width: imageUrl ? 260 : 260,
      height: imageUrl ? 260 : 180
    });

    if (note) {
      setNotes((current) => [...current, note]);
      setNoteText('');
      setImageFile(null);
      setStatus('Note saved.');
      setTimeout(() => setStatus(''), 2400);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('notes').update({ deleted_at: new Date().toISOString() }).eq('id', noteId);
    if (error) {
      setError(error.message);
      return;
    }
    setNotes((current) => current.filter((note) => note.id !== noteId));
  };

  const startDrag = (event: React.PointerEvent, note: any) => {
    event.preventDefault();
    currentDrag.current = {
      noteId: note.id,
      startX: event.clientX,
      startY: event.clientY,
      left: note.x,
      top: note.y
    };
    window.addEventListener('pointermove', dragMove);
    window.addEventListener('pointerup', dragEnd);
  };

  const dragMove = (event: PointerEvent) => {
    if (!currentDrag.current) return;
    const { noteId, startX, startY, left, top } = currentDrag.current;
    const nextX = Math.max(10, left + event.clientX - startX);
    const nextY = Math.max(10, top + event.clientY - startY);
    setNotes((current) => current.map((note) => (note.id === noteId ? { ...note, x: nextX, y: nextY } : note)));
  };

  const dragEnd = async () => {
    if (!currentDrag.current) return;
    const dragged = notes.find((note) => note.id === currentDrag.current?.noteId);
    if (dragged) {
      await updateNote(dragged.id, { x: dragged.x, y: dragged.y });
    }
    currentDrag.current = null;
    window.removeEventListener('pointermove', dragMove);
    window.removeEventListener('pointerup', dragEnd);
  };

  const handleTitleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const title = event.target.value;
    setBoardTitle(title);
    if (titleSaveTimeoutRef.current) {
      window.clearTimeout(titleSaveTimeoutRef.current);
    }
    titleSaveTimeoutRef.current = window.setTimeout(() => {
      saveBoardTitle(title);
      titleSaveTimeoutRef.current = null;
    }, 650);
  }, [saveBoardTitle]);

  const handleTitleBlur = useCallback(() => {
    if (titleSaveTimeoutRef.current) {
      window.clearTimeout(titleSaveTimeoutRef.current);
      titleSaveTimeoutRef.current = null;
    }
    if (boardTitle) {
      saveBoardTitle(boardTitle);
    }
  }, [boardTitle, saveBoardTitle]);

  useEffect(() => {
    return () => {
      if (titleSaveTimeoutRef.current) {
        window.clearTimeout(titleSaveTimeoutRef.current);
      }
    };
  }, []);

  return (
    <section className="board-shell">
      <header className="board-header">
        <div>
          <h2>{boardName}</h2>
          <p>Welcome back, {user.email}.</p>
        </div>
        <div className="board-actions">
          <button type="button" onClick={onSignOut} className="button button-secondary">
            Log out
          </button>
        </div>
      </header>

      <div className="board-actions-panel">
        <label className="small-label">
          Board title
          <input value={boardTitle} onChange={handleTitleChange} onBlur={handleTitleBlur} />
        </label>

        <div className="field-row">
          <label>
            Note text
            <textarea
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="Write a note or leave blank for an image note"
            />
          </label>

          <label>
            Background theme
            <select value={theme} onChange={(event) => setTheme(event.target.value)}>
              {themeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Upload image
            <input
              type="file"
              accept="image/png, image/jpeg, image/webp"
              onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            />
          </label>

          <button type="button" onClick={handleCreateNote} className="button button-primary">
            Add note
          </button>
        </div>

        {status && <p className="notice success">{status}</p>}
        {error && <p className="notice error">{error}</p>}
      </div>

      <div className="board-canvas" aria-live="polite">
        {loading && <div className="board-loading">Loading board…</div>}
        {!loading && notes.length === 0 && <div className="board-empty">Create your first note to start the board.</div>}
        {notes.map((note) => (
          <article
            key={note.id}
            className={`note-card note-${note.theme}`}
            style={{ left: `${note.x}px`, top: `${note.y}px`, width: `${note.width}px`, height: `${note.height}px` }}
            onPointerDown={(event) => startDrag(event, note)}
          >
            {note.image_url ? (
              <img
                src={note.image_url}
                alt={note.content ?? 'Uploaded note image'}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="note-content">{note.content || 'Empty note'}</div>
            )}
            <button type="button" className="note-delete" onClick={() => handleDeleteNote(note.id)}>
              Delete
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
