import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type NumisApi } from '@shared/api'

const invoke = <T>(channel: string, ...args: unknown[]): Promise<T> => ipcRenderer.invoke(channel, ...args)

const api: NumisApi = {
  countries: {
    list: () => invoke(IPC_CHANNELS.countriesList),
    create: (input) => invoke(IPC_CHANNELS.countriesCreate, input),
    update: (id, input) => invoke(IPC_CHANNELS.countriesUpdate, id, input),
    delete: (id) => invoke(IPC_CHANNELS.countriesDelete, id)
  },
  currencies: {
    list: () => invoke(IPC_CHANNELS.currenciesList),
    create: (input) => invoke(IPC_CHANNELS.currenciesCreate, input),
    update: (id, input) => invoke(IPC_CHANNELS.currenciesUpdate, id, input),
    delete: (id) => invoke(IPC_CHANNELS.currenciesDelete, id)
  },
  banknotes: {
    list: (filter) => invoke(IPC_CHANNELS.banknotesList, filter),
    get: (id) => invoke(IPC_CHANNELS.banknotesGet, id),
    create: (input, images) => invoke(IPC_CHANNELS.banknotesCreate, input, images),
    update: (id, input, images) => invoke(IPC_CHANNELS.banknotesUpdate, id, input, images),
    delete: (id) => invoke(IPC_CHANNELS.banknotesDelete, id)
  }
}

contextBridge.exposeInMainWorld('api', api)
