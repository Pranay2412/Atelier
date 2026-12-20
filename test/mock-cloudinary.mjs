import { Writable } from 'node:stream';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cloudinary = require('cloudinary').v2;

cloudinary.uploader.upload_stream = (options, callback) => {
  const stream = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });

  stream.on('finish', () => {
    const publicId = `${options.folder}/${options.public_id}`;
    callback(null, {
      secure_url: `https://res.cloudinary.com/test/image/upload/${publicId}.png`,
      public_id: publicId,
      format: 'png',
      resource_type: 'image',
      bytes: 8,
      width: 1,
      height: 1,
    });
  });

  return stream;
};

cloudinary.uploader.destroy = async () => ({ result: 'ok' });
