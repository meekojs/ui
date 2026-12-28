import type { UIOption } from '../types/ui'
import type { CountryCode } from './countries'
import type { PhoneCountry } from './phone'

import { countryOption } from './countries'
// The calling codes, the areas and the trunk digits are those of libphonenumber, of Google (Apache-2.0).

const CALLING_CODES = new Map(
	`
	AD:376 AE:971 AF:93 AG:1 AI:1 AL:355 AM:374 AO:244 AR:54 AS:1 AT:43 AU:61 AW:297 AX:358
	AZ:994 BA:387 BB:1 BD:880 BE:32 BF:226 BG:359 BH:973 BI:257 BJ:229 BL:590 BM:1 BN:673 BO:591
	BQ:599 BR:55 BS:1 BT:975 BW:267 BY:375 BZ:501 CA:1 CC:61 CD:243 CF:236 CG:242 CH:41 CI:225
	CK:682 CL:56 CM:237 CN:86 CO:57 CR:506 CU:53 CV:238 CW:599 CX:61 CY:357 CZ:420 DE:49 DJ:253
	DK:45 DM:1 DO:1 DZ:213 EC:593 EE:372 EG:20 EH:212 ER:291 ES:34 ET:251 FI:358 FJ:679 FK:500
	FM:691 FO:298 FR:33 GA:241 GB:44 GD:1 GE:995 GF:594 GG:44 GH:233 GI:350 GL:299 GM:220 GN:224
	GP:590 GQ:240 GR:30 GT:502 GU:1 GW:245 GY:592 HK:852 HN:504 HR:385 HT:509 HU:36 ID:62 IE:353
	IL:972 IM:44 IN:91 IO:246 IQ:964 IR:98 IS:354 IT:39 JE:44 JM:1 JO:962 JP:81 KE:254 KG:996
	KH:855 KI:686 KM:269 KN:1 KP:850 KR:82 KW:965 KY:1 KZ:7 LA:856 LB:961 LC:1 LI:423 LK:94
	LR:231 LS:266 LT:370 LU:352 LV:371 LY:218 MA:212 MC:377 MD:373 ME:382 MF:590 MG:261 MH:692 MK:389
	ML:223 MM:95 MN:976 MO:853 MP:1 MQ:596 MR:222 MS:1 MT:356 MU:230 MV:960 MW:265 MX:52 MY:60
	MZ:258 NA:264 NC:687 NE:227 NF:672 NG:234 NI:505 NL:31 NO:47 NP:977 NR:674 NU:683 NZ:64 OM:968
	PA:507 PE:51 PF:689 PG:675 PH:63 PK:92 PL:48 PM:508 PR:1 PS:970 PT:351 PW:680 PY:595 QA:974
	RE:262 RO:40 RS:381 RU:7 RW:250 SA:966 SB:677 SC:248 SD:249 SE:46 SG:65 SH:290 SI:386 SJ:47
	SK:421 SL:232 SM:378 SN:221 SO:252 SR:597 SS:211 ST:239 SV:503 SX:1 SY:963 SZ:268 TC:1 TD:235
	TG:228 TH:66 TJ:992 TK:690 TL:670 TM:993 TN:216 TO:676 TR:90 TT:1 TV:688 TW:886 TZ:255 UA:380
	UG:256 US:1 UY:598 UZ:998 VA:39 VC:1 VE:58 VG:1 VI:1 VN:84 VU:678 WF:681 WS:685 YE:967
	YT:262 ZA:27 ZM:260 ZW:263
`
		.trim()
		.split(/\s+/)
		.map((entry) => entry.split(':') as [CountryCode, string]),
)

/** Those where a number is written with a 0 before it. Not Italy, among others: there it is part of the number. */
const WITH_ZERO = new Set(
	`
	AE AF AL AM AR AT AU AX AZ BA BD BE BG BL BO BR CC CD CH CN CO CU CX DE
	DZ EC EG EH ER ET FI FR GB GE GF GG GH GP HR ID IE IL IM IN IQ IR JE JO
	JP KE KG KH KI KP KR LA LB LI LK LR LT LY MA MC MD ME MF MG MK MM MN MQ
	MW MY NA NG NL NP NZ PE PH PK PM PS PY RE RO RS RW SA SD SE SI SK SL SO
	SS SY TH TR TW TZ UA UG UY VE VN YE YT ZA ZM ZW
`
		.trim()
		.split(/\s+/),
)

/** How the numbers start in those that share their calling code with a bigger one. */
const AREAS: Partial<Record<CountryCode, RegExp>> = {
	AG: /^(?:268)/,
	AI: /^(?:264)/,
	AS: /^(?:684)/,
	AX: /^(?:18)/,
	BB: /^(?:246)/,
	BM: /^(?:441)/,
	BQ: /^(?:[347])/,
	BS: /^(?:242)/,
	CA: /^(?:2(?:04|[23]6|[48]9|5[07]|[67]3)|3(?:06|43|54|6[578]|82)|4(?:03|1[68]|[26]8|3[178]|50|74)|5(?:06|1[49]|48|79|8[147])|6(?:04|[18]3|39|47|72)|7(?:0[59]|42|53|78|8[02])|8(?:[06]7|19|25|7[39])|9(?:0[25]|42))/,
	DM: /^(?:767)/,
	DO: /^(?:8001|8[024]9)/,
	GD: /^(?:473)/,
	GU: /^(?:671)/,
	JM: /^(?:658|876)/,
	KN: /^(?:869)/,
	KY: /^(?:345)/,
	KZ: /^(?:7)/,
	LC: /^(?:758)/,
	MP: /^(?:670)/,
	MS: /^(?:664)/,
	PR: /^(?:787|939)/,
	SJ: /^(?:79)/,
	SX: /^(?:721)/,
	TC: /^(?:649)/,
	TT: /^(?:868)/,
	VA: /^(?:06698)/,
	VC: /^(?:784)/,
	VG: /^(?:284)/,
	VI: /^(?:340)/,
}

/** The first one to think of, when several share a calling code and the number does not say which. */
const MAIN: ReadonlySet<CountryCode> = new Set<CountryCode>(['AU', 'CW', 'FI', 'GB', 'GP', 'IT', 'MA', 'NO', 'RE', 'RU', 'SH', 'US'])

/** The digits of each group, by how many there are: the last ones are longer, as they are said. */
const GROUPS: Partial<Record<number, RegExp>> = {
	7: /^(...)(....)$/,
	8: /^(....)(....)$/,
	10: /^(...)(...)(....)$/,
	11: /^(...)(....)(....)$/,
}

const group = (digits: string) => {
	const [, ...groups] = GROUPS[digits.length]?.exec(digits) ?? []
	return (groups.length > 0 ? groups : (digits.match(/.{1,3}/g) ?? [])).join(' ')
}

/** Some, such as Antarctica, have none of their own. */
export const callingCodeOf = (country: CountryCode) => CALLING_CODES.get(country)

/** That of UICountrySelect, also found by its calling code. */
export const callingOption = (country: CountryCode, locale?: string): UIOption<CountryCode> => {
	const option = countryOption(country, locale)
	const prefix = `+${callingCodeOf(country)}`
	return { ...option, keywords: `${option.keywords} ${prefix}`, label: `${option.label} (${prefix})` }
}

const trunkOf = (country: CountryCode, callingCode: string) => {
	if (WITH_ZERO.has(country)) return /^0/
	if (callingCode === '1') return /^1/
	// Here 8 can also be its first digit: it is only the trunk when there is one too many.
	if (callingCode === '7') return /^8(?=\d{10}$)/
	return
}

export const phoneCountry = (country: CountryCode | undefined): PhoneCountry | undefined => {
	const callingCode = country && callingCodeOf(country)
	return callingCode ? { callingCode, trunk: trunkOf(country, callingCode) } : undefined
}

/** Where a number is from, by how it starts. No calling code is the start of another one. */
export const countryOfPhone = (value: string): CountryCode | undefined => {
	const sharing = [...CALLING_CODES].filter(([, callingCode]) => value.startsWith(`+${callingCode}`))
	const byArea = sharing.find(([country, callingCode]) => AREAS[country]?.test(value.slice(callingCode.length + 1)))
	return (byArea ?? sharing.find(([country]) => MAIN.has(country)) ?? sharing[0])?.[0]
}

/** A number without the part of its country, which is said beside it. Of another country, whole. */
export const formatNationalPhone = (value: string, country: CountryCode | undefined) => {
	if (!value.startsWith('+')) return group(value)
	const callingCode = country && callingCodeOf(country)
	return callingCode && value.startsWith(`+${callingCode}`) ? group(value.slice(callingCode.length + 1)) : `+${group(value.slice(1))}`
}

/** To show it: `+59171234567` is +591 7123 4567. */
export const formatPhone = (value: string) => {
	const country = countryOfPhone(value)
	const national = formatNationalPhone(value, country)
	return country ? `+${callingCodeOf(country)} ${national}` : national
}
