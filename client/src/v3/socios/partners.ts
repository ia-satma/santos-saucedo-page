/* Los socios de la firma, para /team y las fichas. La API pública es la fuente de verdad de
   visibilidad. Los defaults solo sirven para la forma inicial de los datos, nunca para reinsertar
   un socio que el CMS haya ocultado. */
import type { TeamMember } from "@shared/schema";
import { CONFIRMED_PARTNER_SLUGS, isNamedOnTeamPage } from "@/lib/teamPhotoSources";

const byOrder = (a: TeamMember, b: TeamMember) => ((a.order ?? 0) - (b.order ?? 0)) || a.name.localeCompare(b.name);

/** Socio confirmado (uno de los cuatro) que pertenece al catálogo público. */
export const isFirmPartnerSlug = (slug: string | undefined | null) => !!slug && CONFIRMED_PARTNER_SLUGS.has(slug);

/** La visibilidad y el orden del catálogo se respetan también para los socios confirmados. */
export function firmPartners(members: TeamMember[] | undefined | null): TeamMember[] {
  const list = (members ?? []).filter((member) => member.isPartner && isNamedOnTeamPage(member));
  return list.sort(byOrder);
}
