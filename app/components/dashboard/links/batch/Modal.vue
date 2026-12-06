<script setup lang="ts">
import type { SocialLinkInput } from '#shared/utils/social-links'
import { Layers, Loader2 } from '@lucide/vue'
import { SOCIAL_PLATFORMS } from '#shared/utils/social-links'

const { t } = useI18n()
const linksStore = useDashboardLinksStore()
const searchStore = useDashboardLinksSearchStore()
const open = ref(false)
const formId = `social-link-batch-${useId()}`
const valid = ref(false)
const group = ref(0)
const draft = ref<SocialLinkInput>(emptyDraft())
const batch = useSocialLinkBatch({
  onCreated(link) {
    searchStore.syncLink(link, 'create')
    linksStore.notifyLinkUpdate(link, 'create')
  },
})
const { rows, running, submitted, successCount, failedCount } = batch

function emptyDraft(): SocialLinkInput {
  return { url: '', slug: '', campaign: '', platforms: SOCIAL_PLATFORMS.map(platform => platform.id) }
}

function newGroup() {
  if (running.value)
    return
  batch.reset()
  draft.value = emptyDraft()
  group.value++
}

onBeforeRouteLeave(() => !running.value)
function preventUnload(event: BeforeUnloadEvent) {
  event.preventDefault()
  event.returnValue = ''
}
watch(running, (value, _previous, onCleanup) => {
  if (value) {
    window.addEventListener('beforeunload', preventUnload)
    onCleanup(() => window.removeEventListener('beforeunload', preventUnload))
  }
})
</script>

<template>
  <ResponsiveModal
    v-model:open="open"
    :title="t('links.batch.title')"
    :description="t('links.batch.description')"
    content-class="sm:max-w-3xl md:max-w-3xl"
    :prevent-close="running"
  >
    <template #trigger>
      <Button variant="outline">
        <Layers aria-hidden="true" />{{ $t('links.batch.trigger') }}
      </Button>
    </template>
    <DashboardLinksBatchForm
      :key="group"
      v-model:draft="draft"
      :form-id="formId"
      :rows="rows"
      :running="running"
      :submitted="submitted"
      :success-count="successCount"
      @update:valid="valid = $event"
      @create="batch.start"
    />
    <template #footer>
      <Button v-if="submitted" variant="outline" :disabled="running" @click="newGroup">
        {{ $t('links.batch.new_group') }}
      </Button>
      <Button v-if="failedCount" variant="outline" :disabled="running" @click="batch.retry">
        {{ $t('links.batch.retry_failed') }}
      </Button>
      <Button :variant="submitted ? 'default' : 'secondary'" :disabled="running" @click="open = false">
        {{ submitted ? $t('links.batch.done') : $t('common.close') }}
      </Button>
      <Button v-if="!submitted || running" type="submit" :form="formId" :disabled="running || !valid" :aria-busy="running">
        <Loader2
          v-if="running" aria-hidden="true" class="motion-safe:animate-spin"
        />
        {{ $t('links.batch.generate') }}
      </Button>
    </template>
  </ResponsiveModal>
</template>
