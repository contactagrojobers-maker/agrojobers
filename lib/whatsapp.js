// Numéro WhatsApp officiel d'Agrojobers (celui qui doit apparaître dans tous les messages envoyés par l'équipe).
export const OFFICIAL = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';
export const OFFICIAL_LABEL = '+237 675 998 580';
// Un lien wa.me ne peut pas choisir l'expéditeur : le message part du WhatsApp connecté sur l'appareil utilisé.
// On signe donc chaque message avec le numéro officiel, pour que le destinataire sache où répondre.
export const sign = text => `${text}\n\n— Équipe Agrojobers\nWhatsApp officiel : ${OFFICIAL_LABEL}`;
