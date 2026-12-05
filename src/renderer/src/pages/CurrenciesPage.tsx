import ReferenceTable from '../features/reference/ReferenceTable'
import { CURRENCY_CONFIG } from '../features/reference/referenceEntities'
import { useCurrencies } from '../features/reference/useReferenceData'

export default function CurrenciesPage() {
  const data = useCurrencies()
  return <ReferenceTable config={CURRENCY_CONFIG} data={data} />
}
