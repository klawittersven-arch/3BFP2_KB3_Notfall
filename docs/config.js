/* EINSTELLUNGEN – nur die Werte rechts vom Doppelpunkt ändern. */
var CONFIG = {
  // Adresse des Cloudflare-Workers (Projekt „kb3-notfall“, siehe README).
  WORKER_URL: 'https://kb3-notfall.klawittersven.workers.dev',
  // Adresse der Handy-Seite (für den QR-Code am Beamer)
  HANDY_URL: 'https://klawittersven-arch.github.io/3BFP2_KB3_Notfall/w6.html',
  // So viele Stunden merkt sich ein Handy Name und Raumcode.
  RAUMCODE_GUELTIG_STUNDEN: 3,
  // Minuten für die Uhren am Beamer
  MINUTEN_GRUPPENARBEIT: 25,
  MINUTEN_VORTRAG: 2,
  MINUTEN_EINZELAUFGABE: 10,
  // Einfacher Namensfilter (nur Kleinbuchstaben)
  SPERRWOERTER: ['arsch', 'fick', 'fotze', 'hure', 'nutte', 'wichs', 'schlampe', 'bitch', 'fuck', 'shit', 'scheis', 'kacke', 'pisse', 'penis', 'pimmel', 'schwanz', 'muschi', 'vagina', 'titte', 'porn', 'sex', 'nazi', 'hitler', 'neger', 'nigg', 'kanake', 'zigeuner', 'schwuchtel', 'spast', 'mongo', 'behindert', 'missgeburt', 'bastard', 'wixer', 'wixxer', 'opfer', 'dick', 'cock', 'pussy', 'slut', 'whore', 'cunt', 'kill']
};
