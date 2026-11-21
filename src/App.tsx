import { useRef } from 'react'
import { Plus } from 'lucide-react'
import { Button } from './components/ui/Button'
import { useStudioStore } from './store'
import { TopBar } from './components/layout/TopBar'
import { Sidebar } from './components/layout/Sidebar'
import { RequestTabsBar } from './components/layout/RequestTabsBar'
import { RequestBuilder } from './components/request/RequestBuilder'
import { ResponsePanel } from './components/response/ResponsePanel'
import { CodeGenModal } from './components/modals/CodeGenModal'
import { EnvironmentModal } from './components/modals/EnvironmentModal'
import { ImportExportModal } from './components/modals/ImportExportModal'
import { OpenApiModal } from './components/modals/OpenApiModal'
import { JsonValidatorModal } from './components/modals/JsonValidatorModal'
import { SettingsModal } from './components/modals/SettingsModal'

export default function App() {
  const collections = useStudioStore((s) => s.collections)
  const folders = useStudioStore((s) => s.folders)
  const requests = useStudioStore((s) => s.requests)
  const history = useStudioStore((s) => s.history)
  const environments = useStudioStore((s) => s.environments)
  const activeEnvId = useStudioStore((s) => s.activeEnvId)
  const activeRequestId = useStudioStore((s) => s.activeRequestId)
  const openTabIds = useStudioStore((s) => s.openTabIds)
  const useCorsProxy = useStudioStore((s) => s.useCorsProxy)
  const historyLimit = useStudioStore((s) => s.historyLimit)
  const sidebarWidth = useStudioStore((s) => s.sidebarWidth)
  const splitRatio = useStudioStore((s) => s.splitRatio)
  const requestTab = useStudioStore((s) => s.requestTab)
  const responseTab = useStudioStore((s) => s.responseTab)
  const responses = useStudioStore((s) => s.responses)
  const sendingId = useStudioStore((s) => s.sendingId)
  const modal = useStudioStore((s) => s.modal)
  const toast = useStudioStore((s) => s.toast)

  const setModal = useStudioStore((s) => s.setModal)
  const setActiveEnvId = useStudioStore((s) => s.setActiveEnvId)
  const setEnvironments = useStudioStore((s) => s.setEnvironments)
  const setRequestTab = useStudioStore((s) => s.setRequestTab)
  const setResponseTab = useStudioStore((s) => s.setResponseTab)
  const setSplitRatio = useStudioStore((s) => s.setSplitRatio)
  const setSidebarWidth = useStudioStore((s) => s.setSidebarWidth)
  const setUseCorsProxy = useStudioStore((s) => s.setUseCorsProxy)
  const openTab = useStudioStore((s) => s.openTab)
  const closeTab = useStudioStore((s) => s.closeTab)
  const updateActiveRequest = useStudioStore((s) => s.updateActiveRequest)
  const createRequest = useStudioStore((s) => s.createRequest)
  const duplicateRequest = useStudioStore((s) => s.duplicateRequest)
  const deleteRequest = useStudioStore((s) => s.deleteRequest)
  const createCollection = useStudioStore((s) => s.createCollection)
  const renameCollection = useStudioStore((s) => s.renameCollection)
  const deleteCollection = useStudioStore((s) => s.deleteCollection)
  const createFolder = useStudioStore((s) => s.createFolder)
  const renameFolder = useStudioStore((s) => s.renameFolder)
  const deleteFolder = useStudioStore((s) => s.deleteFolder)
  const clearHistory = useStudioStore((s) => s.clearHistory)
  const toggleCollection = useStudioStore((s) => s.toggleCollection)
  const toggleFolder = useStudioStore((s) => s.toggleFolder)
  const selectHistory = useStudioStore((s) => s.selectHistory)
  const deleteHistory = useStudioStore((s) => s.deleteHistory)
  const importCollections = useStudioStore((s) => s.importCollections)
  const importOpenApi = useStudioStore((s) => s.importOpenApi)
  const replaceWorkspace = useStudioStore((s) => s.replaceWorkspace)
  const sendRequest = useStudioStore((s) => s.sendRequest)
  const cancelRequest = useStudioStore((s) => s.cancelRequest)

  const activeRequest =
    requests.find((r) => r.id === activeRequestId) ??
    requests.find((r) => r.id === openTabIds[0]) ??
    null
  const activeEnv = environments.find((e) => e.id === activeEnvId)
  const response = activeRequest ? (responses[activeRequest.id] ?? null) : null
  const sending = sendingId !== null && sendingId === activeRequest?.id

  const splitRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const sidebarDragging = useRef(false)

  return (
    <div className="flex h-full flex-col bg-surface-0 text-text">
      <div className="flex h-full flex-col">
        <TopBar
          environments={environments}
          activeEnvId={activeEnvId}
          onOpenModal={setModal}
        />

        <div
          className="flex min-h-0 flex-1"
          onPointerMove={(e) => {
            if (sidebarDragging.current) {
              setSidebarWidth(Math.min(420, Math.max(200, e.clientX)))
            }
            if (dragging.current && splitRef.current) {
              const rect = splitRef.current.getBoundingClientRect()
              const ratio = (e.clientY - rect.top) / rect.height
              setSplitRatio(Math.min(0.75, Math.max(0.25, ratio)))
            }
          }}
          onPointerUp={() => {
            sidebarDragging.current = false
            dragging.current = false
          }}
        >
          <div style={{ width: sidebarWidth }} className="flex shrink-0">
            <Sidebar
              collections={collections}
              folders={folders}
              requests={requests}
              history={history}
              activeRequestId={activeRequest?.id ?? null}
              onSelectRequest={openTab}
              onSelectHistory={selectHistory}
              onDeleteHistory={deleteHistory}
              onClearHistory={clearHistory}
              onToggleCollection={toggleCollection}
              onToggleFolder={toggleFolder}
              onNewRequest={createRequest}
              onNewCollection={createCollection}
              onNewFolder={createFolder}
              onDuplicateRequest={duplicateRequest}
              onDeleteRequest={deleteRequest}
              onDeleteCollection={deleteCollection}
              onDeleteFolder={deleteFolder}
              onRenameCollection={renameCollection}
              onRenameFolder={renameFolder}
            />
          </div>

          <div
            className="split-handle split-handle-v"
            onPointerDown={(e) => {
              e.preventDefault()
              sidebarDragging.current = true
              ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
            }}
          />

          <main className="flex min-w-0 flex-1 flex-col">
            <RequestTabsBar
              openIds={openTabIds.filter((id) => requests.some((r) => r.id === id))}
              activeId={activeRequest?.id ?? null}
              requests={requests}
              onSelect={openTab}
              onClose={closeTab}
            />

            {activeRequest ? (
              <div ref={splitRef} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 overflow-hidden" style={{ height: `${splitRatio * 100}%` }}>
                  <RequestBuilder
                    request={activeRequest}
                    environment={activeEnv}
                    sending={sending}
                    useCorsProxy={useCorsProxy}
                    activeTab={requestTab}
                    onTabChange={setRequestTab}
                    onChange={updateActiveRequest}
                    onSend={sendRequest}
                    onCancel={cancelRequest}
                    onToggleProxy={setUseCorsProxy}
                  />
                </div>

                <div
                  className="split-handle split-handle-h"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    dragging.current = true
                    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
                  }}
                />

                <div className="min-h-0 flex-1 overflow-hidden">
                  <ResponsePanel
                    response={response}
                    loading={sending}
                    activeTab={responseTab}
                    onTabChange={setResponseTab}
                    onCancel={cancelRequest}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-1">
                <p className="text-[13px] font-medium text-text">No request open</p>
                <p className="text-xs text-text-dim">
                  Pick one from the sidebar or start a new one.
                </p>
                <Button size="sm" className="mt-3" onClick={() => createRequest()}>
                  <Plus className="h-3.5 w-3.5" />
                  New request
                </Button>
              </div>
            )}
          </main>
        </div>

        <footer className="flex h-6 shrink-0 items-center gap-4 border-t border-border bg-surface-1 px-3 text-[11px] text-text-dim">
          <span>{activeEnv?.name ?? 'No environment'}</span>
          <span>CORS proxy {useCorsProxy ? 'on' : 'off'}</span>
          <span className="ml-auto tabular-nums">
            {requests.length} {requests.length === 1 ? 'request' : 'requests'}
          </span>
        </footer>
      </div>

      <CodeGenModal
        open={modal === 'codegen'}
        onClose={() => setModal(null)}
        request={activeRequest}
        environment={activeEnv}
      />
      <EnvironmentModal
        open={modal === 'environment'}
        onClose={() => setModal(null)}
        environments={environments}
        activeEnvId={activeEnvId}
        onEnvChange={setActiveEnvId}
        onEnvironmentsChange={setEnvironments}
      />
      <ImportExportModal
        mode={modal === 'import' || modal === 'export' ? modal : null}
        onClose={() => setModal(null)}
        workspace={{
          collections,
          folders,
          requests,
          environments,
          activeEnvId,
          activeRequestId,
          openTabIds,
          useCorsProxy,
          history,
          sidebarWidth,
          historyLimit,
        }}
        onImportCollections={importCollections}
        onImportWorkspace={replaceWorkspace}
      />
      <OpenApiModal
        open={modal === 'openapi'}
        onClose={() => setModal(null)}
        onImport={importOpenApi}
      />
      <JsonValidatorModal open={modal === 'json-validator'} onClose={() => setModal(null)} />
      <SettingsModal open={modal === 'settings'} onClose={() => setModal(null)} />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-9 z-50 flex justify-center">
          <div
            role="status"
            className="rounded-md border border-border bg-surface-0 px-3 py-2 text-[13px] text-text shadow-md"
          >
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
