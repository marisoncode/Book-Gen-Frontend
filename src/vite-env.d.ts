/// <reference types="vite/client" />

declare module "lucide-react" {
  import type { ComponentType, SVGProps } from "react";
  export type LucideProps = SVGProps<SVGSVGElement> & {
    size?: string | number;
    strokeWidth?: string | number;
  };
  export type LucideIcon = ComponentType<LucideProps>;
  const icons: Record<string, LucideIcon>;
  export const BookOpen: LucideIcon;
  export const FilePlus2: LucideIcon;
  export const FolderOpen: LucideIcon;
  export const LayoutDashboard: LucideIcon;
  export const Palette: LucideIcon;
  export const Settings: LucideIcon;
  export const Sparkles: LucideIcon;
  export const Type: LucideIcon;
  export const UploadCloud: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const Clock: LucideIcon;
  export const FileOutput: LucideIcon;
  export const Trash2: LucideIcon;
  export const ArrowLeft: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const FileText: LucideIcon;
  export const Upload: LucideIcon;
  export const XCircle: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const Download: LucideIcon;
  export const Edit3: LucideIcon;
  export const Layers: LucideIcon;
  export const Play: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const ShieldCheck: LucideIcon;
  export const Copy: LucideIcon;
  export const Eye: LucideIcon;
  export const EyeOff: LucideIcon;
  export const Grid: LucideIcon;
  export const Lock: LucideIcon;
  export const Plus: LucideIcon;
  export const Redo2: LucideIcon;
  export const Save: LucideIcon;
  export const Square: LucideIcon;
  export const Undo2: LucideIcon;
  export const Unlock: LucideIcon;
  export const ZoomIn: LucideIcon;
  export const ZoomOut: LucideIcon;
  export const ChevronLeft: LucideIcon;
  export const ChevronRight: LucideIcon;
  export const Menu: LucideIcon;
  export const Mic: LucideIcon;
  export const MicOff: LucideIcon;
  export const X: LucideIcon;
}
