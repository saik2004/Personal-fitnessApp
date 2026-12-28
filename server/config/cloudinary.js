const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadVideoBuffer = (fileBuffer, originalName = 'exercise-video') => {
  return new Promise((resolve, reject) => {
    const cleanName = originalName
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .toLowerCase();

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'video',
        folder: 'fitness-pwa/exercises',
        public_id: `${cleanName}_${Date.now()}`,
        timeout: 300000,
        eager: [{ quality: 'auto:good', format: 'mp4' }],
        eager_async: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve({
          videoUrl: result.eager?.[0]?.secure_url || result.secure_url,
          videoPublicId: result.public_id,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
};

const deleteCloudinaryVideo = async (publicId) => {
  if (!publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: 'video',
    });
  } catch (error) {
    console.error(`Cloudinary video delete error: ${error.message}`);
    return null;
  }
};

module.exports = {
  cloudinary,
  uploadVideoBuffer,
  deleteCloudinaryVideo,
};
