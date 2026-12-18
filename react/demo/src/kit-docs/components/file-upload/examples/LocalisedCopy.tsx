import { FileUpload } from "@cjlapao/ui-kit";
import type { FileRejection, FileUploadLabels } from "@cjlapao/ui-kit";

const FRENCH: Partial<FileUploadLabels> = {
  title: "Déposez vos fichiers ici",
  description: "Glissez-déposez, ou parcourez votre appareil.",
  browse: "Choisir des fichiers",
  remove: "Retirer",
  loading: "Traitement des fichiers…",
  empty: "Aucun fichier sélectionné",
  selectedFiles: "Fichiers sélectionnés",
};

const FRENCH_REASONS: Record<FileRejection["code"], string> = {
  type: "ce format n’est pas accepté.",
  size: "ce fichier dépasse la taille autorisée.",
  count: "le formulaire est déjà plein.",
};

const explainInFrench = (rejection: FileRejection): string =>
  `${rejection.file.name} : ${FRENCH_REASONS[rejection.code]}`;

/**
 * All seven strings are the app’s to take over — the prompt, the line under it, the
 * action, the word that opens each remove name, what the prompt says while busy, the
 * empty caption and the list’s accessible name. The three rejection sentences are the
 * kit’s own English and the only copy this card does not hand over, which is exactly
 * what `rejectionMessage` exists for.
 *
 * `lang` goes on the wrapper: FileUpload accepts no HTML attributes, so nothing would
 * reach the card if it were set there.
 */
export default function LocalisedCopy() {
  return (
    <div lang="fr" className="w-full max-w-xl">
      <FileUpload
        multiple
        maxFiles={2}
        aria-label="Joindre des fichiers au dossier"
        labels={FRENCH}
        rejectionMessage={explainInFrench}
      />
    </div>
  );
}
