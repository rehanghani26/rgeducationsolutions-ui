# School ERP setup

Set VITE_API_BASE_URL in ui/.env to the server API URL. Restart the UI development server after changing it.

Uploads are sent to the server, which stores supported files in a private AWS S3 bucket. Configure AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_S3_BUCKET_NAME in the server environment. The server returns temporary signed URLs for viewing files.

For school branding, open Settings > School Profile, upload the logo or banner, and save the changes. If an upload fails, check the server configuration, bucket permissions and server logs.
