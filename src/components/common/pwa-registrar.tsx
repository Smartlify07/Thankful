import { PwaOfflineToast } from '@/components/pwa/pwa-offline-toast'
import { PwaUpdateToast } from '@/components/pwa/pwa-update-toast'
import { usePwa } from '@/hooks/use-pwa'

export function PwaRegistrar() {
  const { needRefresh, offlineReady, reload, dismissUpdate, dismissOffline } =
    usePwa()

  return (
    <>
      <PwaUpdateToast
        open={needRefresh}
        onReload={reload}
        onDismiss={dismissUpdate}
      />
      <PwaOfflineToast
        open={offlineReady && !needRefresh}
        onDismiss={dismissOffline}
      />
    </>
  )
}
