import { menuItems } from '../../config/menu-items';
import { MenuModel } from '../../app/dataModels/common/common';
import { IAppUser, IMyAccess } from '../../app/dataModels/models/IAppUser';

/** Only for admins, whatever is ticked. */
export const adminPages = ['userRoles'];
/** Cannot be switched off, or nobody could switch it on again. */
export const alwaysOn = ['setting', 'userRoles'];
/** A single receipt also opens for those who take the money. */
const detailsOf: Record<string, string[]> = { printReceipt: ['payments', 'pendingFees'] };

/** "/main/masters/package" → "masters/package" */
export const pathOf = (page: MenuModel): string => page.route!.slice('/main/'.length);

/** The page of the menu that belongs to an address: "/main/renewal/3" is a page of "/main/renewal". */
export function menuPageOf(url: string): MenuModel | undefined {
  const path = url.split(/[?#]/)[0] + '/';
  return menuItems.flatMap(item => item.children ?? [item]).find(page => page.route && path.startsWith(page.route + '/'));
}

export function canSee(path: string, me: IMyAccess): boolean {
  if (me.hiddenPages.includes(path) && !alwaysOn.includes(path)) {
    return false;
  }
  return me.isAdmin || (!adminPages.includes(path) && me.pages.includes(path));
}

/** Addresses outside the menu, such as "page not found", are open to everybody. */
export function canOpen(url: string, me: IMyAccess): boolean {
  const page = menuPageOf(url);
  if (!page) {
    return true;
  }
  const isDetail = url.split(/[?#]/)[0].length > page.route!.length + 1;
  return canSee(pathOf(page), me) || (isDetail && !!detailsOf[pathOf(page)]?.some(path => canSee(path, me)));
}

/** The left menu of this user, without empty groups. */
export const visibleMenu = (me: IMyAccess): MenuModel[] => menuItems.flatMap(item => {
  if (!item.children) {
    return canSee(pathOf(item), me) ? [item] : [];
  }
  const children = item.children.filter(page => canSee(pathOf(page), me));
  return children.length ? [{ ...item, children }] : [];
});

/** The first page after signing in. */
export const homeOf = (me: IMyAccess): string | null => {
  const first = visibleMenu(me)[0];
  return (first?.children?.[0] ?? first)?.route ?? null;
};

export interface PageGroup {
  name: string;
  pages: { path: string; name: string }[];
}

/** The pages that can be given to a user. Pages that are not built yet and those of the admin are left out. */
export const pageGroups: PageGroup[] = menuItems.map(item => ({
  name: item.displayName,
  pages: (item.children ?? [item]).filter(page => !page.soon && !adminPages.includes(pathOf(page)))
    .map(page => ({ path: pathOf(page), name: page.displayName }))
})).filter(group => group.pages.length);
export const allPages: string[] = pageGroups.flatMap(group => group.pages.map(page => page.path));

/** In words, for a list: "Whole Billing, Payments" would be too long for many pages. */
export function pagesText(pages: string[]): string {
  const known = allPages.filter(path => pages.includes(path)).length;
  if (known === allPages.length) {
    return 'All pages';
  }
  const parts = pageGroups.map(group => ({ group, chosen: group.pages.filter(page => pages.includes(page.path)) }))
    .filter(part => part.chosen.length)
    .map(({ group, chosen }) => chosen.length === group.pages.length ? group.name : chosen.map(page => page.name).join(', '));
  return parts.join(', ') || 'No pages';
}

/** Somebody must be left who can create users. */
export const isLastAdmin = (users: IAppUser[], user: IAppUser): boolean =>
  user.isAdmin && user.isActive && users.filter(u => u.isAdmin && u.isActive).length === 1;

/** What is wrong with a sign-in name, or null. */
export function userNameProblem(userName: string, users: IAppUser[], appUserId: number): string | null {
  const name = userName.trim();
  if (!/^[a-z0-9._-]{3,30}$/i.test(name)) {
    return 'Use 3 to 30 letters or numbers, without spaces.';
  }
  return users.some(u => u.appUserId !== appUserId && u.userName.toLowerCase() === name.toLowerCase())
    ? 'This username is taken.' : null;
}

/** Hides buttons to pages this user cannot open. Other links, such as a name in a table, become plain text. */
export function blockedLinksCss(me: IMyAccess): string {
  const blocked = menuItems.flatMap(item => item.children ?? [item]).flatMap(({ route }) => [
    ...(canOpen(route!, me) ? [] : [`a[href="${route}"]`, `a[href^="${route}?"]`]),
    ...(canOpen(`${route}/1`, me) ? [] : [`a[href^="${route}/"]`]),
  ]);
  return !blocked.length ? '' : `.page :is(${blocked.join(',')}) { pointer-events: none; color: inherit !important; text-decoration: none; }
.page :is(${blocked.join(',')}):is(.btn, .gym-button) { display: none !important; }`;
}
