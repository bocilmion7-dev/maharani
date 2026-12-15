'use client';
import {Card} from '../../components/ui/card';
import {Textarea} from '../../components/ui/textarea';
import {Button} from '../../components/ui/button';
import {Alert} from '../../components/ui/alert';
import {Input} from '../../components/ui/input';
import {useState} from 'react';
import {contentFields, imageFields, imageLabels} from '../../lib/content';

export default function Content({settings, onAction, busy}: {settings: any[]; busy: boolean; onAction: (e: React.FormEvent<HTMLFormElement>) => Promise<void>}) {
  const values = Object.fromEntries(settings.map(s => [s.key, s.value]));
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(contentFields.map(([k, , d]) => [k, values[k] ?? d])));
  const dirty = contentFields.some(([k, , d]) => draft[k] !== (values[k] ?? d));
  return (
    <div className="cms">
      <div className="section-heading">
        <div>
          <small>WEBSITE EDITOR</small>
          <h2>Konten publik</h2>
        </div>
        <a className="button" href="/" target="_blank" rel="noreferrer">Lihat website</a>
      </div>
      <form onSubmit={onAction}>
        <input type="hidden" name="action" value="content_save" />
        {contentFields.map(([k, label]) => (
          <label key={k}>
            {label}
            <Textarea
              name={k}
              value={draft[k]}
              required={['title', 'headline', 'cta'].includes(k)}
              maxLength={k === 'title' || k === 'cta' ? 80 : k === 'headline' ? 180 : 3000}
              onChange={e => setDraft({...draft, [k]: e.target.value})}
            />
          </label>
        ))}
        <Alert>{dirty ? 'Ada perubahan belum tersimpan' : 'Konten sesuai data tersimpan'}</Alert>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !dirty}>Simpan semua konten</Button>
          <Button
            type="button"
            className="secondary"
            disabled={busy || !dirty}
            onClick={() => setDraft(Object.fromEntries(contentFields.map(([k, , d]) => [k, values[k] ?? d])))}
          >
            Batalkan perubahan
          </Button>
        </div>
      </form>
      <aside className="min-w-0">
        <Card className="cms-preview">
          <small>PREVIEW KONTEN</small>
          {values.logo && <img width="48" src={values.logo} alt="Logo" />}
          <h3>{draft.title}</h3>
          {values.banner && <img src={values.banner} alt="Banner" />}
          <h2>{draft.headline}</h2>
          <p>{draft.subtitle}</p>
          <span className="button">{draft.cta}</span>
          <h3>{draft.promo_title}</h3>
          <p>{draft.promo_text}</p>
          {values.promo_image && <img src={values.promo_image} alt="Promo" />}
          {values.cafe_image && <img src={values.cafe_image} alt="Cafe" />}
          {(['gallery_1', 'gallery_2', 'gallery_3'] as const).map(k => values[k] && <img key={k} src={values[k]} alt={k} />)}
          {([
            ['Tentang kami', draft.about],
            ['Jam operasional', draft.hours],
            ['Ketentuan', draft.terms],
            ['Kontak', draft.contact],
            ['FAQ', draft.faq]
          ]).map(([label, value]) => (
            <section key={label}>
              <h3>{label}</h3>
              <p>{value}</p>
            </section>
          ))}
          <footer>{draft.footer}</footer>
        </Card>
        {imageFields.map(k => (
          <Card key={k}>
            <h3>{imageLabels[k] || k}</h3>
            {values[k] && <img className="cms-image" src={values[k]} alt={k} />}
            <form onSubmit={onAction}>
              <input type="hidden" name="action" value={k} />
              <Input aria-label={'Pilih gambar ' + k} type="file" name="image" accept="image/jpeg,image/png,image/webp" required />
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy}>Unggah</Button>
                {values[k] && (
                  <>
                    <a className="button secondary" href={values[k]} target="_blank" rel="noreferrer">Lihat</a>
                    <form onSubmit={onAction} style={{display: 'inline'}}>
                      <input type="hidden" name="action" value="content_image_remove" />
                      <input type="hidden" name="key" value={k} />
                      <Button type="submit" className="secondary" disabled={busy}>Hapus</Button>
                    </form>
                  </>
                )}
              </div>
            </form>
          </Card>
        ))}
      </aside>
    </div>
  );
}
