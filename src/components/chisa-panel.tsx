"use client";
import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState } from "react";

const Viewer = dynamic(() => import("./chisa-viewer"), { ssr: false });
const URL_MODEL = "/models/chisa/chisa.glb";
const labels = { loading: "Memuat Chisa…", ready: "", missing: "Model 3D belum dipasang", error: "Model 3D tidak bisa ditampilkan" };

class Boundary extends Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ChisaPanel() {
  const [status, setStatus] = useState<keyof typeof labels>("loading");
  const [found, setFound] = useState(false);
  const ready = useCallback(() => setStatus("ready"), []);
  const fail = useCallback(() => {
    setFound(false);
    setStatus("error");
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const webgl = !!document.createElement("canvas").getContext("webgl2");
      const res = webgl ? await fetch(URL_MODEL, { method: "HEAD" }).catch(() => null) : null;
      if (!alive) return;
      if (res?.ok) setFound(true);
      else setStatus(webgl ? "missing" : "error");
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section aria-label="Karakter Chisa" className="relative h-36 shrink-0 border-b border-mute/20 lg:h-auto lg:w-80 lg:border-b-0 lg:border-l">
      {status !== "ready" && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-sm text-mute">
          <span aria-hidden className="grid size-16 place-items-center rounded-full border border-thread font-serif text-3xl text-paper">C</span>
          <p role="status">{labels[status]}</p>
        </div>
      )}
      {found && (
        <div className="absolute inset-0">
          <Boundary onError={fail}>
            <Viewer url={URL_MODEL} onReady={ready} onFail={fail} />
          </Boundary>
        </div>
      )}
      {status === "ready" && (
        <a href="https://sketchfab.com/3d-models/chisa-wuthering-waves-character-graceful-fighter-7e16d31a04994b829e10a90cb569698e" target="_blank" rel="noreferrer" className="absolute bottom-1 right-2 text-xs text-mute">
          Model: naziafaiz (CC BY)
        </a>
      )}
    </section>
  );
}
