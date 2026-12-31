import { gymSettings } from '../../config/gym-settings';
import { IUsers } from '../../app/dataModels/models/IUser';

/** With the country code. */
function fullNumber(member: Pick<IUsers, 'contactNumber'>): string {
  const digits = String(member.contactNumber ?? '').replace(/\D/g, '');
  return digits.length === 10 ? gymSettings.countryCode + digits : digits;
}

/** Opens a WhatsApp chat with the text filled in. Nothing is sent until the user presses send there. */
export function whatsAppLink(member: Pick<IUsers, 'contactNumber'>, text: string): string {
  return `https://wa.me/${fullNumber(member)}?text=${encodeURIComponent(text)}`;
}

/** Opens the text message app with the text filled in. "?&" is understood by Android and iPhone. */
export const textMessageLink = (member: Pick<IUsers, 'contactNumber'>, text: string): string =>
  `sms:+${fullNumber(member)}?&body=${encodeURIComponent(text)}`;
