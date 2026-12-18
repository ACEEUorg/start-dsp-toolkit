export default function ImageCreditsPage() {
  const credits = [
    {
      language: "English",
      heading: "Stock & Hero Imagery:",
      text: "All general illustrative photographs, background concepts, and project hero images are sourced from Pexels under the official Pexels Open License. Under these terms, assets are free for commercial and non-commercial educational use without the requirement of individual copyright clearance or financial compensation.",
    },
    {
      language: "German",
      heading: "Stock- und Hauptbilder:",
      text: "Alle allgemeinen Illustrationsfotos, Hintergrundmotive und Hauptbilder des Projekts stammen von Pexels unter der offiziellen Pexels Open License. Nach diesen Bedingungen dürfen die Materialien kostenlos für kommerzielle und nicht kommerzielle Bildungszwecke genutzt werden, ohne dass eine individuelle Urheberrechtsklärung oder eine finanzielle Vergütung erforderlich ist.",
    },
    {
      language: "Greek",
      heading: "Φωτογραφίες αρχείου και κύριες εικόνες:",
      text: "Όλες οι γενικές επεξηγηματικές φωτογραφίες, οι εικόνες υποβάθρου και οι κύριες εικόνες του έργου προέρχονται από το Pexels βάσει της επίσημης άδειας Pexels Open License. Σύμφωνα με τους όρους αυτούς, το υλικό διατίθεται δωρεάν για εμπορική και μη εμπορική εκπαιδευτική χρήση, χωρίς να απαιτείται ατομική έγκριση πνευματικών δικαιωμάτων ή οικονομική αποζημίωση.",
    },
    {
      language: "Spanish",
      heading: "Imágenes de archivo y principales:",
      text: "Todas las fotografías ilustrativas generales, los conceptos de fondo y las imágenes principales del proyecto proceden de Pexels bajo la licencia oficial Pexels Open License. Conforme a estos términos, los recursos son de uso gratuito con fines educativos comerciales y no comerciales, sin necesidad de autorización individual de derechos de autor ni de compensación económica.",
    },
  ];

  return (
    <div>
      <h2 className="mb-6 text-3xl font-display font-bold tracking-tight text-seafoam-900">
        Image Credits
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        {credits.map((credit) => (
          <section
            key={credit.language}
            className="rounded-xl border border-seafoam-200 bg-white p-6 shadow-sm"
          >
            <h3 className="mb-3 text-xl font-semibold text-seafoam-900">
              {credit.language}
            </h3>
            <p className="mb-2 font-semibold text-gray-800">{credit.heading}</p>
            <p className="leading-relaxed text-gray-700">{credit.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
