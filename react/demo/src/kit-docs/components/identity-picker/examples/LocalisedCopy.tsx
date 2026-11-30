import { IdentityPicker, type IdentityPickerLabels } from "@cjlapao/ui-kit";

/**
 * Every string this card draws is the app’s to supply.
 *
 * The component holds no translated copy of its own: the heading, the selector
 * segment labels, the search placeholder, the empty-state sentence, the name the
 * header avatar announces itself as — all of it comes from `labels`, and the
 * dropzone’s own lines from `uploadLabels`. Supplying `description` also replaces the
 * sentence the card would otherwise compose from the kinds it offers, which is
 * why the French card below does not read like the English one above.
 */
const FRENCH: Partial<IdentityPickerLabels> = {
  title: "Identité du projet",
  description:
    "Choisissez un emoji, téléversez une image ou utilisez des initiales.",
  reset: "Réinitialiser",
  emoji: "Sélecteur d’emojis",
  upload: "Téléverser une image",
  monogram: "Monogramme",
  search: "Rechercher un emoji (ex. fusée, feu, code)",
  recommended: "Recommandés",
  all: "Tous",
  empty: "Aucun emoji ne correspond à votre recherche.",
  initials: "Initiales",
  automatic: "Utiliser des initiales automatiques",
  preview: "Aperçu de l’identité",
  categories: "Catégories d’emojis",
};

export default function LocalisedCopy() {
  return (
    // The card takes no HTML attributes of its own, so the app marks the
    // language on the element around it.
    <div className="w-full max-w-xl" lang="fr">
      <IdentityPicker
        name="Projet Atlas"
        labels={FRENCH}
        uploadLabels={{
          title: "Déposez une image ici",
          description: "SVG ou PNG · glisser-déposer, ou parcourir l’appareil",
        }}
      />
    </div>
  );
}
