import ReferenceTable from '../features/reference/ReferenceTable'
import { COUNTRY_CONFIG } from '../features/reference/referenceEntities'
import { useCountries } from '../features/reference/useReferenceData'

export default function CountriesPage() {
  const data = useCountries()
  return <ReferenceTable config={COUNTRY_CONFIG} data={data} />
}
