import { useEffect, useState } from 'react';

const EMPTY = {
  title: '',
  description: '',
  coverImageUrl: '',
  venueName: '',
  venueAddress: '',
  city: '',
  state: '',
  country: '',
  startAt: '',
  endAt: '',
  applicationDeadline: '',
  exhibitionType: 'physical',
  status: 'draft',
  ticketPriceRupees: '',
  capacity: '',
};

export function ExhibitionForm({ exhibition, onSave, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!exhibition) return setForm(EMPTY);
    setForm({
      title: exhibition.title,
      description: exhibition.description || '',
      coverImageUrl: exhibition.coverImageUrl || '',
      venueName: exhibition.venue?.name || '',
      venueAddress: exhibition.venue?.address || '',
      city: exhibition.venue?.city || '',
      state: exhibition.venue?.state || '',
      country: exhibition.venue?.country || '',
      startAt: exhibition.startAt?.slice(0, 16) || '',
      endAt: exhibition.endAt?.slice(0, 16) || '',
      applicationDeadline: exhibition.applicationDeadline?.slice(0, 16) || '',
      exhibitionType: exhibition.exhibitionType || 'physical',
      status: exhibition.status || 'draft',
      ticketPriceRupees: exhibition.ticketPricePaise
        ? String(exhibition.ticketPricePaise / 100)
        : '',
      capacity: exhibition.capacity || '',
    });
  }, [exhibition]);

  const update = (key, value) => setForm({ ...form, [key]: value });

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (new Date(form.endAt) <= new Date(form.startAt)) {
      setError('End date must be after start date.');
      return;
    }
    if (new Date(form.applicationDeadline) >= new Date(form.startAt)) {
      setError('Application deadline must precede start date.');
      return;
    }
    setSubmitting(true);
    try {
      await onSave({
        title: form.title,
        description: form.description,
        coverImageUrl: form.coverImageUrl || undefined,
        venue: {
          name: form.venueName,
          address: form.venueAddress,
          city: form.city,
          state: form.state,
          country: form.country,
        },
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        applicationDeadline: new Date(form.applicationDeadline).toISOString(),
        exhibitionType: form.exhibitionType,
        status: form.status,
        ticketPricePaise: form.ticketPriceRupees === ''
          ? 0
          : Math.round(Number(form.ticketPriceRupees) * 100),
        capacity: form.capacity === '' ? undefined : Number(form.capacity),
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="artwork-form" onSubmit={submit}>
      <div className="form-heading">
        <div><p className="eyebrow">{exhibition ? 'Edit exhibition' : 'New exhibition'}</p><h2>{exhibition ? 'Update exhibition' : 'Create exhibition'}</h2></div>
        {onCancel ? <button type="button" className="text-button" onClick={onCancel}>Cancel</button> : null}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="form-grid">
        <label className="wide"><span>Title</span><input required value={form.title} onChange={(e) => update('title', e.target.value)} /></label>
        <label className="wide"><span>Description</span><textarea rows="4" value={form.description} onChange={(e) => update('description', e.target.value)} /></label>
        <label className="wide"><span>Cover image URL</span><input type="url" value={form.coverImageUrl} onChange={(e) => update('coverImageUrl', e.target.value)} /></label>
        <label><span>Venue</span><input required value={form.venueName} onChange={(e) => update('venueName', e.target.value)} /></label>
        <label><span>City</span><input required value={form.city} onChange={(e) => update('city', e.target.value)} /></label>
        <label className="wide"><span>Address</span><input value={form.venueAddress} onChange={(e) => update('venueAddress', e.target.value)} /></label>
        <label><span>State</span><input value={form.state} onChange={(e) => update('state', e.target.value)} /></label>
        <label><span>Country</span><input value={form.country} onChange={(e) => update('country', e.target.value)} /></label>
        <label><span>Start date</span><input type="datetime-local" required value={form.startAt} onChange={(e) => update('startAt', e.target.value)} /></label>
        <label><span>End date</span><input type="datetime-local" required value={form.endAt} onChange={(e) => update('endAt', e.target.value)} /></label>
        <label><span>Application deadline</span><input type="datetime-local" required value={form.applicationDeadline} onChange={(e) => update('applicationDeadline', e.target.value)} /></label>
        <label><span>Exhibition type</span><select value={form.exhibitionType} onChange={(e) => update('exhibitionType', e.target.value)}><option value="physical">Physical</option><option value="virtual">Virtual</option><option value="hybrid">Hybrid</option></select></label>
        <label><span>Status</span><select value={form.status} onChange={(e) => update('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <label><span>Pass price (₹)</span><input type="number" min="0" step="0.01" value={form.ticketPriceRupees} onChange={(e) => update('ticketPriceRupees', e.target.value)} /></label>
        <label><span>Pass capacity</span><input type="number" min="1" value={form.capacity} onChange={(e) => update('capacity', e.target.value)} /></label>
      </div>
      <button className="primary-button" disabled={submitting}>{submitting ? 'Saving…' : exhibition ? 'Save exhibition' : 'Create exhibition'}</button>
    </form>
  );
}
