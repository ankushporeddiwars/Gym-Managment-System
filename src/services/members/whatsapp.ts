import { gymSettings } from '../../config/gym-settings';
import { IUsers } from '../../app/dataModels/models/IUser';

/** Opens a WhatsApp chat with the text filled in. Nothing is sent until the user presses send there. */
export function whatsAppLink(member: Pick<IUsers, 'contactNumber'>, text: string): string {
  const digits = String(member.contactNumber ?? '').replace(/\D/g, '');
  const number = digits.length === 10 ? gymSettings.countryCode + digits : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
