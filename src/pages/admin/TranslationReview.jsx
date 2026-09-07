import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDocs, limit, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useLang } from "../../context/LangContext";
import { pickI18n } from "../../hooks/useLangFallback";

function FieldRow({ label, es, en, onChange, multiline=false }) {
  const Input = multiline ? "textarea" : "input";
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-gray-200 py-4">
      <div className="text-sm font-medium text-gray-600">{label}</div>
      <div><Input className="w-full rounded border p-2" value={es} readOnly /></div>
      <div>
        <Input
          className="w-full rounded border p-2"
          value={en}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

export default function TranslationReview() {
  const { lang, setLang } = useLang();
  useEffect(()=>{ if(lang!=='en') setLang('en'); },[lang,setLang]);

  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [edited, setEdited] = useState({}); // {id: {titleEn, descEn, slugEn}}

  const qRef = useMemo(() => {
    const col = collection(db, "properties");
    return query(
      col,
      where("needs_review", "==", true),
      orderBy("title.es"),
      limit(25)
    );
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const snap = await getDocs(qRef);
      const arr = [];
      snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
      setItems(arr);
      setLoading(false);
    })();
  }, [qRef]);

  const setEdit = (id, patch) => setEdited(prev => ({ ...prev, [id]: { ...(prev[id]||{}), ...patch } }));

  const handleSave = async (it) => {
    setSaving(true);
    try {
      const e = edited[it.id] || {};
      const patch = {};

      // Si el usuario editó, aplica; si no, conserva lo existente
      if (e.titleEn != null) patch["title.en"] = e.titleEn;
      if (e.descEn  != null) patch["description.en"] = e.descEn;
      if (e.slugEn  != null) patch["slug.en"] = e.slugEn;

      // Al guardar correcciones, deja de requerir revisión
      patch["needs_review"] = false;

      if (Object.keys(patch).length) {
        await updateDoc(doc(db, "properties", it.id), patch);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async (it) => {
    // Borra EN + hashes para forzar retraducción por Function
    const patch = {
      "title.en": null,
      "description.en": null,
      "slug.en": null,
      "title_meta.es_hash": null,
      "description_meta.es_hash": null,
      "slug_meta.es_hash": null,
      "needs_review": true,
    };
    await updateDoc(doc(db, "properties", it.id), patch);
  };

  if (loading) return <div className="p-6">Cargando…</div>;

  return (
    <section className="p-6">
      <h1 className="text-2xl font-bold">Revisión de traducciones</h1>
      <p className="text-sm text-gray-600 mb-4">
        Edita los campos en inglés. Usa “Regenerar” para traducir de nuevo desde ES.
      </p>

      <div className="space-y-8">
        {items.map((it) => {
          const titleEs = pickI18n(it.title, "es");
          const descEs  = pickI18n(it.description, "es");
          const slugEs  = pickI18n(it.slug, "es");

          const cur = edited[it.id] || {};
          const titleEn = cur.titleEn ?? pickI18n(it.title, "en");
          const descEn  = cur.descEn  ?? pickI18n(it.description, "en");
          const slugEn  = cur.slugEn  ?? pickI18n(it.slug, "en");

          return (
            <div key={it.id} className="rounded-lg border bg-white shadow">
              <div className="flex items-center justify-between border-b p-4">
                <div>
                  <div className="text-lg font-semibold">{titleEs || "(Sin título ES)"}</div>
                  <div className="text-xs text-gray-500">{it.id}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded bg-gray-100 px-3 py-1 text-sm"
                    onClick={() => handleRegenerate(it)}
                    disabled={saving}
                  >
                    Regenerar
                  </button>
                  <button
                    className="rounded bg-black px-3 py-1 text-sm text-white"
                    onClick={() => handleSave(it)}
                    disabled={saving}
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-500 mb-2">
                  <div></div><div>ES</div><div>EN</div>
                </div>

                <FieldRow label="Título"
                  es={titleEs}
                  en={titleEn}
                  onChange={(v)=>setEdit(it.id,{titleEn:v})}
                />
                <FieldRow label="Descripción"
                  es={descEs}
                  en={descEn}
                  multiline
                  onChange={(v)=>setEdit(it.id,{descEn:v})}
                />
                <FieldRow label="Slug"
                  es={slugEs}
                  en={slugEn}
                  onChange={(v)=>setEdit(it.id,{slugEn:v})}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}