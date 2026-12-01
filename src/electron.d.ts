export {}

declare global {
  interface Window {
    tourenManager?: {
      saveMissionBriefPdf: () => Promise<{
        success: boolean
        canceled: boolean
        filePath?: string
      }>
    }
  }
}
