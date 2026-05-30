-- Create a public storage bucket for note image uploads
select storage.create_bucket('images', { public: true });
