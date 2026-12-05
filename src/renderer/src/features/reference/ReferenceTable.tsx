import { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ClearIcon from '@mui/icons-material/Clear'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import SearchIcon from '@mui/icons-material/Search'
import { parseApiError } from '@shared/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useNotify } from '../../components/notification-context'
import type { ReferenceData } from './useReferenceData'
import type { ReferenceEntityConfig } from './referenceEntities'
import {
  filterReferenceItems,
  sortReferenceItems,
  type ReferenceInput,
  type ReferenceItem,
  type SortDirection,
  type SortField
} from './referenceLogic'
import ReferenceFormDialog from './ReferenceFormDialog'

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50, 100]
const DEFAULT_ROWS_PER_PAGE = 25

export interface ReferenceTableProps {
  config: ReferenceEntityConfig
  /** Result of useCountries() or useCurrencies(). */
  data: ReferenceData<ReferenceItem>
}

const COLUMNS: { field: SortField; label: string; width?: number }[] = [
  { field: 'name', label: 'Nom' },
  { field: 'isoCode', label: 'Code ISO', width: 140 }
]

/** Searchable, sortable, paginated table with create / edit / delete for a reference entity. */
export default function ReferenceTable({ config, data }: ReferenceTableProps) {
  const notify = useNotify()
  const { items, loading, error, reload } = data

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ field: SortField; direction: SortDirection }>({ field: 'name', direction: 'asc' })
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS_PER_PAGE)

  const [form, setForm] = useState<{ open: boolean; item: ReferenceItem | null; key: number }>({
    open: false,
    item: null,
    key: 0
  })
  // The item is kept after closing so the dialog text does not vanish during its exit transition.
  const [deletion, setDeletion] = useState<{ open: boolean; item: ReferenceItem | null }>({ open: false, item: null })

  const rows = useMemo(
    () => sortReferenceItems(filterReferenceItems(items, query), sort.field, sort.direction),
    [items, query, sort]
  )
  // Clamp the page when the list shrinks (search, deletion).
  const lastPage = Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1)
  const currentPage = Math.min(page, lastPage)
  const pageRows = rows.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage)

  const toggleSort = (field: SortField) => {
    setSort((s) => ({ field, direction: s.field === field && s.direction === 'asc' ? 'desc' : 'asc' }))
    setPage(0)
  }

  const openForm = (item: ReferenceItem | null) => setForm((f) => ({ open: true, item, key: f.key + 1 }))
  const closeForm = () => setForm((f) => ({ ...f, open: false }))

  const save = async (input: ReferenceInput) => {
    const api = config.api()
    if (form.item) {
      await api.update(form.item.id, input)
      notify(config.updatedMessage)
    } else {
      await api.create(input)
      notify(config.createdMessage)
    }
    closeForm()
    await reload()
  }

  const confirmDelete = async () => {
    const item = deletion.item
    // Ignore a second click while the dialog fades out: the row is already being deleted.
    if (!item || !deletion.open) return
    setDeletion({ open: false, item })
    try {
      await config.api().delete(item.id)
      notify(config.deletedMessage)
      await reload()
    } catch (e) {
      notify(parseApiError(e).message, 'error')
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h5" component="h1" sx={{ flexGrow: 1 }}>
          {config.title}
          {!error && !loading && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1.5 }}>
              {query.trim() ? `${rows.length} sur ${items.length}` : items.length}
            </Typography>
          )}
        </Typography>
        <TextField
          size="small"
          placeholder={config.searchPlaceholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(0)
          }}
          sx={{ width: 320 }}
          slotProps={{
            htmlInput: { 'aria-label': 'Rechercher' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Effacer la recherche" onClick={() => {
                      setQuery('')
                      setPage(0)
                    }}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : undefined
            }
          }}
        />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm(null)}>
          Ajouter
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void reload()}>
              Réessayer
            </Button>
          }
        >
          Impossible de charger la liste : {error}
        </Alert>
      )}

      <Paper variant="outlined">
        <Box sx={{ height: 4 }}>{loading && <LinearProgress aria-label="Chargement" />}</Box>
        <TableContainer>
          <Table size="small" aria-label={config.title}>
            <TableHead>
              <TableRow>
                {COLUMNS.map((col) => (
                  <TableCell
                    key={col.field}
                    sx={{ width: col.width }}
                    sortDirection={sort.field === col.field ? sort.direction : false}
                  >
                    <TableSortLabel
                      active={sort.field === col.field}
                      direction={sort.field === col.field ? sort.direction : 'asc'}
                      onClick={() => toggleSort(col.field)}
                    >
                      {col.label}
                    </TableSortLabel>
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ width: 120 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>{item.name}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>
                    {item.isoCode ?? (
                      <Typography component="span" variant="body2" color="text.disabled">
                        —
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Tooltip title="Modifier">
                      <IconButton size="small" aria-label={`Modifier ${item.name}`} onClick={() => openForm(item)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Supprimer">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Supprimer ${item.name}`}
                        onClick={() => setDeletion({ open: true, item })}
                      >
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && !error && pageRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    {query.trim() ? `${config.emptyLabel} ne correspond à « ${query.trim()} ».` : `${config.emptyLabel}.`}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={rows.length}
          page={currentPage}
          onPageChange={(_e, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(Number(e.target.value))
            setPage(0)
          }}
        />
      </Paper>

      <ReferenceFormDialog
        key={form.key}
        open={form.open}
        title={form.item ? config.editTitle : config.addTitle}
        isoLength={config.isoLength}
        isoLabel={config.isoLabel}
        isoHelper={config.isoHelper}
        initial={form.item}
        existing={items}
        onClose={closeForm}
        onSubmit={save}
      />

      <ConfirmDialog
        open={deletion.open}
        title={config.deleteTitle}
        message={deletion.item ? config.deleteMessage(deletion.item.name) : ''}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletion((d) => ({ ...d, open: false }))}
      />
    </Stack>
  )
}
