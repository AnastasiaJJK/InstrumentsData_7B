"use client";

import {
  ArrowDownUp, ArrowUpRight, Camera, Check, ChevronDown, CircleHelp,
  FileImage, Filter, LoaderCircle, MoreHorizontal, Pencil, Plus, Search,
  SlidersHorizontal, Trash2, X,
} from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Instrument = {
  id: string;
  person_name: string;
  instrument_name: string;
  part_number: string;
  serial_number: string;
  photo_url: string | null;
  created_at: string;
};

type InstrumentForm = {
  personName: string;
  instrumentName: string;
  partNumber: string;
  serialNumber: string;
  photoUrl: string;
};

const blankForm: InstrumentForm = { personName: "", instrumentName: "", partNumber: "", serialNumber: "", photoUrl: "" };
const dateFormatter = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", year: "numeric" });

export default function InstrumentManager() {
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Instrument | null>(null);
  const [form, setForm] = useState<InstrumentForm>(blankForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadInstruments = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/instruments", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudieron cargar los instrumentos.");
      setInstruments(result.instruments);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se pudo conectar con la base de datos.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadInitialInstruments() {
      try {
        const response = await fetch("/api/instruments", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "No se pudieron cargar los instrumentos.");
        if (!cancelled) { setInstruments(result.instruments); setError(""); }
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "No se pudo conectar con la base de datos.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void loadInitialInstruments();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredInstruments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    if (!query) return instruments;
    return instruments.filter((instrument) => [instrument.person_name, instrument.instrument_name, instrument.part_number, instrument.serial_number]
      .some((value) => value.toLocaleLowerCase("es").includes(query)));
  }, [instruments, search]);

  function openCreate() {
    setSelected(null); setForm(blankForm); setPhoto(null); setPhotoPreview(""); setError(""); setIsModalOpen(true);
  }

  function openEdit(instrument: Instrument) {
    setSelected(instrument);
    setForm({ personName: instrument.person_name, instrumentName: instrument.instrument_name, partNumber: instrument.part_number, serialNumber: instrument.serial_number, photoUrl: instrument.photo_url ?? "" });
    setPhoto(null); setPhotoPreview(instrument.photo_url ?? ""); setError(""); setIsModalOpen(true);
  }

  function closeModal() { if (!isSaving) setIsModalOpen(false); }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Elegí un archivo de imagen válido."); return; }
    if (file.size > 4 * 1024 * 1024) { setError("La foto debe pesar menos de 4 MB."); return; }
    setError(""); setPhoto(file); setPhotoPreview(URL.createObjectURL(file));
  }

  async function saveInstrument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setIsSaving(true); setError("");
    try {
      let photoUrl = form.photoUrl;
      if (photo) {
        const uploadForm = new FormData(); uploadForm.set("file", photo);
        const uploadResponse = await fetch("/api/upload", { method: "POST", body: uploadForm });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadResult.error || "No se pudo subir la foto.");
        photoUrl = uploadResult.url;
      }
      const response = await fetch(selected ? `/api/instruments/${selected.id}` : "/api/instruments", {
        method: selected ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, photoUrl: photoUrl || null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo guardar el instrumento.");
      setIsModalOpen(false); setNotice(selected ? "Cambios guardados correctamente." : "Instrumento agregado al inventario.");
      await loadInstruments();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Ocurrió un error al guardar.");
    } finally { setIsSaving(false); }
  }

  async function deleteInstrument(instrument: Instrument) {
    if (!window.confirm(`¿Eliminar ${instrument.instrument_name} (${instrument.serial_number})?`)) return;
    setDeletingId(instrument.id); setError("");
    try {
      const response = await fetch(`/api/instruments/${instrument.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo eliminar el instrumento.");
      setNotice("Instrumento eliminado."); await loadInstruments();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Ocurrió un error al eliminar.");
    } finally { setDeletingId(null); }
  }

  function updateField(field: keyof InstrumentForm, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" aria-label="Instrumenta, inicio"><span className="brand-mark"><SlidersHorizontal size={19} strokeWidth={2.2} /></span><span>instrumenta<span className="brand-period">.</span></span></a>
        <div className="sidebar-section-label">ESPACIO DE TRABAJO</div>
        <button className="workspace-switcher" type="button"><span className="workspace-avatar">T</span><span className="workspace-info"><strong>Mi taller</strong><small>Inventario general</small></span><ChevronDown size={16} className="workspace-chevron" /></button>
        <div className="sidebar-section-label nav-label">GESTIÓN</div>
        <nav className="sidebar-nav" aria-label="Navegación principal">
          <a className="nav-item active" href="#inventario"><SlidersHorizontal size={17} /><span>Instrumentos</span><span className="nav-count">{instruments.length}</span></a>
          <a className="nav-item" href="#personas" onClick={(event) => event.preventDefault()}><CircleHelp size={17} /><span>Personas</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>¿Necesitás ayuda?</strong><p>Consultá la guía para administrar tu inventario.</p><a href="https://vercel.com/docs" target="_blank" rel="noreferrer">Ver guía <ArrowUpRight size={13} /></a></div>
          <div className="profile-row"><span className="profile-avatar">AD</span><span className="profile-copy"><strong>Administrador</strong><small>Panel de inventario</small></span><MoreHorizontal size={18} className="profile-more" /></div>
        </div>
      </aside>

      <section className="main-area" id="inicio">
        <header className="topbar"><div className="breadcrumbs"><span>Mi taller</span><span className="breadcrumb-slash">/</span><strong>Instrumentos</strong></div><div className="topbar-right"><span className="status-dot" /> Inventario actualizado <span className="topbar-divider" /><button className="icon-button" aria-label="Más opciones" type="button"><MoreHorizontal size={19} /></button></div></header>
        <div className="content-wrap" id="inventario">
          <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> CONTROL DE ACTIVOS</div><h1>Instrumentos</h1><p className="page-subtitle">Todo tu equipo, organizado y siempre a mano.</p></div><button type="button" className="primary-button" onClick={openCreate}><Plus size={17} strokeWidth={2.5} /> Agregar instrumento</button></div>

          <div className="stats-row">
            <div className="stat-card"><div className="stat-top"><span>Total de instrumentos</span><span className="stat-icon blue"><SlidersHorizontal size={16} /></span></div><div className="stat-number">{isLoading ? "—" : instruments.length.toString().padStart(2, "0")}</div><div className="stat-foot"><span className="stat-dot blue-dot" /> En el inventario</div></div>
            <div className="stat-card"><div className="stat-top"><span>Personas asignadas</span><span className="stat-icon green"><Check size={17} /></span></div><div className="stat-number">{isLoading ? "—" : new Set(instruments.map((item) => item.person_name)).size.toString().padStart(2, "0")}</div><div className="stat-foot"><span className="stat-dot green-dot" /> Con equipo a cargo</div></div>
            <div className="stat-card stat-card-note"><div className="stat-top"><span>Seguimiento simple</span><span className="stat-icon amber"><ArrowDownUp size={16} /></span></div><div className="stat-note-title">Cada pieza en su lugar.</div><div className="stat-foot">Identificá tu equipo sin perder tiempo.</div></div>
          </div>

          <div className="table-panel">
            <div className="panel-heading"><div><h2>Inventario completo</h2><p>Consultá y administrá tus instrumentos.</p></div><button type="button" className="filter-button" onClick={() => setSearch("")}><Filter size={15} /> Filtros <span className="filter-chevron">⌄</span></button></div>
            <div className="table-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, serie o persona..." aria-label="Buscar instrumentos" />{search && <button type="button" aria-label="Limpiar búsqueda" onClick={() => setSearch("")}><X size={14} /></button>}</label><div className="results-label">{filteredInstruments.length} {filteredInstruments.length === 1 ? "resultado" : "resultados"}</div></div>
            {error && !isModalOpen && <div className="inline-alert" role="alert"><span>{error}</span><button type="button" onClick={() => void loadInstruments()}>Reintentar</button></div>}
            <div className="table-scroll"><table>
              <thead><tr><th>INSTRUMENTO</th><th>NRO. DE PARTE</th><th>NRO. DE SERIE</th><th>RESPONSABLE</th><th>AGREGADO</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {isLoading ? <tr><td className="empty-cell" colSpan={6}><LoaderCircle className="spin" size={21} /> Cargando inventario...</td></tr>
                  : filteredInstruments.length === 0 ? <tr><td className="empty-cell" colSpan={6}><div className="empty-state"><span className="empty-icon"><FileImage size={22} /></span><strong>{search ? "No encontramos coincidencias" : "Tu inventario empieza acá"}</strong><span>{search ? "Probá con otro nombre, número de parte o serie." : "Agregá tu primer instrumento para tener todo organizado."}</span>{!search && <button type="button" className="secondary-button" onClick={openCreate}><Plus size={15} /> Agregar instrumento</button>}</div></td></tr>
                  : filteredInstruments.map((instrument, index) => <tr key={instrument.id}>
                    <td><div className="instrument-cell"><div className="instrument-photo">{instrument.photo_url ? <Image src={instrument.photo_url} alt={instrument.instrument_name} width={39} height={39} unoptimized /> : <Camera size={18} />}</div><div className="instrument-copy"><strong>{instrument.instrument_name}</strong><span>Instrumento <span className="row-index">· {String(index + 1).padStart(2, "0")}</span></span></div></div></td>
                    <td><span className="table-mono">{instrument.part_number}</span></td><td><span className="table-mono">{instrument.serial_number}</span></td>
                    <td><div className="person-cell"><span className="person-avatar">{instrument.person_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("es")}</span><span>{instrument.person_name}</span></div></td>
                    <td><span className="date-text">{dateFormatter.format(new Date(instrument.created_at))}</span></td>
                    <td><div className="row-actions"><button type="button" aria-label={`Editar ${instrument.instrument_name}`} onClick={() => openEdit(instrument)}><Pencil size={15} /></button><button type="button" aria-label={`Eliminar ${instrument.instrument_name}`} disabled={deletingId === instrument.id} onClick={() => void deleteInstrument(instrument)}>{deletingId === instrument.id ? <LoaderCircle className="spin" size={15} /> : <Trash2 size={15} />}</button></div></td>
                  </tr>)}
              </tbody>
            </table></div>
            <div className="table-footer"><span>Mostrando <strong>{filteredInstruments.length}</strong> de <strong>{instruments.length}</strong> instrumentos</span><button type="button" className="export-button" onClick={() => window.print()}><ArrowUpRight size={14} /> Exportar vista</button></div>
          </div>
          <footer className="page-footer"><span>© Instrumenta</span><span>Hecho para mantener todo en orden <span className="footer-sparkle">✳</span></span></footer>
        </div>
      </section>

      {notice && <div className="toast" role="status"><span className="toast-check"><Check size={15} /></span>{notice}<button type="button" onClick={() => setNotice("")} aria-label="Cerrar aviso"><X size={15} /></button></div>}
      {isModalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
        <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> FICHA DE EQUIPO</span><h2 id="modal-title">{selected ? "Editar instrumento" : "Nuevo instrumento"}</h2><p>Completá los datos para mantener tu inventario al día.</p></div><button type="button" className="modal-close" onClick={closeModal} aria-label="Cerrar"><X size={19} /></button></div>
          <form onSubmit={saveInstrument}>
            <div className="photo-upload-row"><div className="photo-upload-preview">{photoPreview ? <Image src={photoPreview} alt="Vista previa" width={46} height={46} unoptimized /> : <Camera size={22} />}</div><div className="photo-upload-copy"><strong>Foto del instrumento</strong><span>JPG, PNG o WebP · máximo 4 MB</span></div><label className="upload-button"><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={choosePhoto} />{photoPreview ? "Cambiar" : "Subir foto"}</label></div>
            <div className="form-grid">
              <label className="form-field full-field"><span>Nombre del instrumento <b>*</b></span><input required maxLength={160} value={form.instrumentName} onChange={(event) => updateField("instrumentName", event.target.value)} placeholder="Ej. Multímetro digital" /></label>
              <label className="form-field"><span>Número de parte <b>*</b></span><input required maxLength={100} value={form.partNumber} onChange={(event) => updateField("partNumber", event.target.value)} placeholder="Ej. FLUKE-117" /></label>
              <label className="form-field"><span>Número de serie <b>*</b></span><input required maxLength={100} value={form.serialNumber} onChange={(event) => updateField("serialNumber", event.target.value)} placeholder="Ej. SN-009241" /></label>
              <label className="form-field full-field"><span>Persona responsable <b>*</b></span><input required maxLength={160} value={form.personName} onChange={(event) => updateField("personName", event.target.value)} placeholder="Nombre y apellido" /></label>
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="modal-actions"><button type="button" className="cancel-button" onClick={closeModal} disabled={isSaving}>Cancelar</button><button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? <><LoaderCircle className="spin" size={16} /> Guardando...</> : <><Check size={16} /> {selected ? "Guardar cambios" : "Agregar instrumento"}</>}</button></div>
          </form>
        </section>
      </div>}
    </main>
  );
}