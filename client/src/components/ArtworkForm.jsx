import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.js';

const EMPTY = {
  title: '',
  description: '',
  category: '',
  medium: '',
  priceRupees: '',
  quantity: 1,
  status: 'draft',
  width: '',
  height: '',
  depth: '',
  unit: 'cm',
};

export function ArtworkForm({ artwork, onSave, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  useEffect(() => {
    if (!artwork) {
      setForm(EMPTY);
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }
    setForm({
      title: artwork.title || '',
      description: artwork.description || '',
      category: artwork.category || '',
      medium: artwork.medium || '',
      priceRupees: artwork.pricePaise ? String(artwork.pricePaise / 100) : '',
      quantity: artwork.quantity || 1,
      status: artwork.status || 'draft',
      width: artwork.dimensions?.width ?? '',
      height: artwork.dimensions?.height ?? '',
      depth: artwork.dimensions?.depth ?? '',
      unit: artwork.dimensions?.unit || 'cm',
    });
    setSelectedFile(null);
    setPreviewUrl(artwork.images?.[0]?.url || '');
  }, [artwork]);

  useEffect(
    () => () => {
      if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const update = (field, value) => setForm({ ...form, [field]: value });

  const selectFile = (event) => {
    const file = event.target.files?.[0];
    setError('');
    setUploadMessage('');

    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('The selected image exceeds the 5 MB limit.');
      event.target.value = '';
      return;
    }

    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let uploadData = null;

      if (selectedFile) {
        setUploading(true);
        setUploadMessage('Uploading artwork image…');
        const multipart = new FormData();
        multipart.append('file', selectedFile);
        const response = await apiRequest('/uploads/artwork', {
          method: 'POST',
          body: multipart,
        });
        uploadData = response.data;
        setUploadMessage('Artwork image uploaded.');
      } else if (!artwork) {
        throw new Error('Select an artwork image before publishing.');
      }

      const body = {
        title: form.title,
        description: form.description,
        category: form.category,
        medium: form.medium,
        pricePaise: Math.round(Number(form.priceRupees) * 100),
        quantity: Number(form.quantity),
        status: form.status,
        dimensions: {
          width: form.width === '' ? undefined : Number(form.width),
          height: form.height === '' ? undefined : Number(form.height),
          depth: form.depth === '' ? undefined : Number(form.depth),
          unit: form.unit,
        },
      };
      if (uploadData) {
        body.images = [
          {
            url: uploadData.secure_url,
            publicId: uploadData.public_id,
            altText: form.title,
          },
        ];
        body.uploadToken = uploadData.uploadToken;
      }
      await onSave(body);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  return (
    <form className="artwork-form" onSubmit={submit}>
      <div className="form-heading">
        <div>
          <p className="eyebrow">{artwork ? 'Edit work' : 'New work'}</p>
          <h2>{artwork ? 'Update artwork' : 'Add an artwork'}</h2>
        </div>
        {onCancel ? (
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="form-grid">
        <label className="wide">
          <span>Title</span>
          <input required value={form.title} onChange={(event) => update('title', event.target.value)} />
        </label>
        <label className="wide">
          <span>Description</span>
          <textarea
            rows="4"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
          />
        </label>
        <label>
          <span>Category</span>
          <input required value={form.category} onChange={(event) => update('category', event.target.value)} />
        </label>
        <label>
          <span>Medium</span>
          <input value={form.medium} onChange={(event) => update('medium', event.target.value)} />
        </label>
        <div className="image-upload wide">
          <label>
            <span>{artwork ? 'Replace artwork image' : 'Artwork image'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={selectFile}
            />
            <small>JPEG, PNG or WebP · Maximum 5 MB</small>
          </label>
          {previewUrl ? (
            <div className="image-preview">
              <img src={previewUrl} alt="Artwork preview" />
              {selectedFile ? (
                <span>{selectedFile.name}</span>
              ) : (
                <span>Current artwork image</span>
              )}
            </div>
          ) : null}
          {uploadMessage ? <p className="upload-success">{uploadMessage}</p> : null}
        </div>
        <label>
          <span>Price (₹)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={form.priceRupees}
            onChange={(event) => update('priceRupees', event.target.value)}
          />
        </label>
        <label>
          <span>Quantity</span>
          <input
            type="number"
            min="1"
            required
            value={form.quantity}
            onChange={(event) => update('quantity', event.target.value)}
          />
        </label>
        <label>
          <span>Availability</span>
          <select value={form.status} onChange={(event) => update('status', event.target.value)}>
            <option value="draft">Draft</option>
            <option value="available">Available</option>
          </select>
        </label>
        <label>
          <span>Width</span>
          <input type="number" min="0" value={form.width} onChange={(event) => update('width', event.target.value)} />
        </label>
        <label>
          <span>Height</span>
          <input type="number" min="0" value={form.height} onChange={(event) => update('height', event.target.value)} />
        </label>
        <label>
          <span>Depth</span>
          <input type="number" min="0" value={form.depth} onChange={(event) => update('depth', event.target.value)} />
        </label>
        <label>
          <span>Unit</span>
          <select value={form.unit} onChange={(event) => update('unit', event.target.value)}>
            <option value="cm">cm</option>
            <option value="in">in</option>
          </select>
        </label>
      </div>
      <button className="primary-button" disabled={submitting || uploading}>
        {uploading
          ? 'Uploading image…'
          : submitting
            ? 'Saving…'
            : artwork
              ? 'Save changes'
              : 'Publish artwork'}
      </button>
    </form>
  );
}
