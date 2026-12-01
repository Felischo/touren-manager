import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MAX_ATTACHMENT_SIZE, validateAttachment } from '../src/utils/attachments'
import { parseAppBackup } from '../src/utils/backup'

const validBackup = {
  format: 'touren-manager-backup',
  version: 1,
  exportedAt: '2026-12-01T10:00:00.000Z',
  profile: {
    name: 'Test',
    language: 'de',
    units: 'metric',
    skillLevel: 'beginner',
  },
  appearance: {
    theme: 'dark',
    font: 'manrope',
    fontSize: 'medium',
  },
  data: {
    expeditions: [{
      id: 'expedition-1',
      name: 'Alpentour',
      region: 'Alpen',
      startDate: '2026-12-10',
      endDate: '2026-12-12',
      status: 'Planung',
      distance: 'Noch offen',
      currency: 'CHF',
      participants: [{ id: 'person-1', name: 'Alex', role: 'Navigation' }],
      equipmentIds: [],
      waypoints: [],
    }],
    equipment: [],
    packedByExpedition: {},
    meals: [],
    waypoints: [],
    documentsByExpedition: {
      'expedition-1': [{
        id: 'document-1',
        name: 'Permit',
        category: 'Genehmigung',
        uploadedAt: '01.12.2026',
        completed: false,
        attachmentId: 'attachment-1',
      }],
    },
    budgetsByExpedition: {
      'expedition-1': [{ id: 'budget-1', name: 'Zug', category: 'Transport', amount: 25 }],
    },
  },
  attachments: [{
    id: 'attachment-1',
    name: 'permit.pdf',
    type: 'application/pdf',
    size: 5,
    addedAt: '2026-12-01T10:00:00.000Z',
    dataUrl: 'data:application/pdf;base64,JVBERiU=',
  }],
}

describe('parseAppBackup', () => {
  it('restores a validated profile, expedition, currency, participants, and attachment', () => {
    const backup = parseAppBackup(JSON.stringify(validBackup))

    assert.equal(backup.profile.name, 'Test')
    assert.equal(backup.data.expeditions[0].currency, 'CHF')
    assert.equal(backup.data.expeditions[0].participants?.[0].role, 'Navigation')
    assert.equal(backup.attachments[0].blob.size, 5)
    assert.equal(backup.attachments[0].blob.type, 'application/pdf')
  })

  it('rejects backups whose document attachment is missing', () => {
    const incompleteBackup = structuredClone(validBackup)
    incompleteBackup.attachments = []

    assert.throws(
      () => parseAppBackup(JSON.stringify(incompleteBackup)),
      /Anhang.*fehlt/,
    )
  })

  it('rejects unsupported backup versions and malformed JSON', () => {
    assert.throws(
      () => parseAppBackup(JSON.stringify({ ...validBackup, version: 2 })),
      /inkompatiblen Version/,
    )
    assert.throws(() => parseAppBackup('{broken'), /gültiges JSON/)
  })
})

describe('validateAttachment', () => {
  it('accepts supported document files within the size limit', () => {
    const file = new File([new Uint8Array([1])], 'permit.pdf', { type: 'application/pdf' })
    assert.equal(validateAttachment(file), null)
  })

  it('rejects unsupported, empty, and oversized files', () => {
    const unsupported = new File(['image'], 'photo.gif', { type: 'image/gif' })
    const empty = new File([], 'empty.pdf', { type: 'application/pdf' })
    const oversized = new File([new Uint8Array(MAX_ATTACHMENT_SIZE + 1)], 'large.pdf', { type: 'application/pdf' })

    assert.match(validateAttachment(unsupported) ?? '', /PDF.*JPG.*PNG/)
    assert.match(validateAttachment(empty) ?? '', /leer/)
    assert.match(validateAttachment(oversized) ?? '', /10 MB/)
  })
})
