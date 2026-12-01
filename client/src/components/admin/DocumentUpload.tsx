import { useRef, useState } from "react";
import { getAuthHeaders, loadAdminSession } from "@/lib/adminAuth";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, X, FileText } from "lucide-react";

export interface UploadedDoc {
  url: string;
  name: string;
}

const MAX_DOCUMENTS = 20;
const MAX_DOCUMENT_MB = 100;

// Cargador privado compartido por presentaciones, posts, carruseles y membretes.
export function DocumentUpload({
  docs,
  onChange,
  onUploadingChange,
  maxTotalMb,
  disabled = false,
}: {
  docs: UploadedDoc[];
  onChange: (docs: UploadedDoc[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  maxTotalMb?: number;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadedSizes = useRef(new Map<string, number>());
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");

  const uploadFiles = async (files: FileList) => {
    setError("");
    setUploading(true);
    onUploadingChange?.(true);
    const next: UploadedDoc[] = [...docs];
    let totalBytes = docs.reduce((total, document) => total + (uploadedSizes.current.get(document.url) ?? 0), 0);
    try {
      // Una pestaña restaurada puede conservar la cookie pero no el token CSRF en memoria.
      // Se renueva una sola vez antes del lote para que la carga múltiple no falle en silencio.
      await loadAdminSession(true);
      const candidates = Array.from(files).slice(0, Math.max(0, MAX_DOCUMENTS - docs.length));
      if (candidates.length < files.length) {
        setError(`Se admiten hasta ${MAX_DOCUMENTS} documentos.`);
      }
      for (let index = 0; index < candidates.length; index++) {
        const file = candidates[index];
        const extension = file.name.split(".").at(-1)?.toLowerCase();
        if (extension === "doc" || extension === "ppt") {
          setError(`Guarda "${file.name}" como ${extension === "doc" ? "DOCX" : "PPTX"} y vuelve a subirlo.`);
          continue;
        }
        if (file.size > MAX_DOCUMENT_MB * 1024 * 1024) {
          setError(`"${file.name}" supera el máximo seguro de ${MAX_DOCUMENT_MB} MB por archivo.`);
          continue;
        }
        if (maxTotalMb && totalBytes + file.size > maxTotalMb * 1024 * 1024) {
          setError(`"${file.name}" supera el máximo de ${maxTotalMb} MB para el conjunto.`);
          continue;
        }
        setUploadStatus(`Subiendo y comprobando ${index + 1} de ${candidates.length}: ${file.name}`);
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/presentations/upload", {
          method: "POST",
          headers: { ...getAuthHeaders() }, // sin Content-Type: el navegador pone el boundary
          body: fd,
          credentials: "include",
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setError(
            typeof body?.error === "string"
              ? body.error
              : `No se pudo subir "${file.name}" (máx ${MAX_DOCUMENT_MB} MB; .pdf/.docx/.pptx/.tex/.txt/.md).`,
          );
          continue;
        }
        const data = await res.json();
        if (!data?.url) throw new Error("La carga no devolvió una referencia de archivo.");
        next.push({ url: data.url, name: data.name || file.name });
        uploadedSizes.current.set(data.url, file.size);
        totalBytes += file.size;
        onChange([...next]);
      }
    } catch {
      setError("La carga se interrumpió. Los documentos que ya aparecen en la lista se conservan. Vuelve a seleccionar los archivos pendientes.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      setUploadStatus("");
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = (url: string) => {
    uploadedSizes.current.delete(url);
    onChange(docs.filter((d) => d.url !== url));
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.pptx,.doc,.ppt,.tex,.txt,.md"
        className="hidden"
        disabled={disabled || uploading}
        onChange={(e) => e.target.files && e.target.files.length > 0 && uploadFiles(e.target.files)}
        data-testid="input-presentation-docs"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || uploading || docs.length >= MAX_DOCUMENTS}
        data-testid="button-upload-docs"
      >
        {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
        Subir documentos
      </Button>

      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
      {uploadStatus && <p className="text-xs text-muted-foreground" aria-live="polite">{uploadStatus}</p>}
      <p className="text-xs text-muted-foreground">Hasta {MAX_DOCUMENTS} archivos, {MAX_DOCUMENT_MB} MB por archivo{maxTotalMb ? ` y ${maxTotalMb} MB en total` : ""}.</p>
      <p className="text-xs text-muted-foreground">PDF con texto, Word DOCX, PowerPoint PPTX, TXT, MD o TEX. Los archivos se comprueban antes de añadirlos a la lista.</p>

      {docs.length > 0 && (
        <ul className="space-y-1">
          {docs.map((d) => (
            <li key={d.url} className="flex items-center justify-between gap-2 text-sm border bg-muted/40 px-3 py-1.5 rounded-md">
              <span className="flex items-center gap-2 truncate">
                <FileText className="w-4 h-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{d.name}</span>
              </span>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => remove(d.url)}
                aria-label={`Quitar ${d.name}`}
                className="text-muted-foreground hover:text-red-600"
                data-testid={`button-remove-doc`}
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
