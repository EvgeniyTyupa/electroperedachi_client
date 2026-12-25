import config from '../config/legalEntities.json'

// Change activeProfile in config/legalEntities.json to switch both languages together.
export function legalEntityValues(locale) {
    const language = locale === 'en' ? 'en' : 'ua'
    const profile = config.profiles[config.activeProfile]
    if (!profile) throw new Error('Unknown active legal entity profile')
    return { legalName: profile.name[language], legalTaxId: profile.taxId, legalAddress: profile.address[language] }
}
