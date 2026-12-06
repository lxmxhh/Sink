<script setup lang="ts">
import { Check, Copy } from '@lucide/vue'
import { useTimeoutFn } from '@vueuse/core'
import { toast } from 'vue-sonner'

const props = defineProps<{ url: string, platform: string }>()
const { t } = useI18n()
const copied = ref(false)
const { start } = useTimeoutFn(() => copied.value = false, 1600, { immediate: false })

async function copyLink() {
  copied.value = false
  try {
    await navigator.clipboard.writeText(props.url)
    copied.value = true
    start()
  }
  catch {
    toast.error(t('links.batch.copy_failed'))
  }
}
</script>

<template>
  <Button
    type="button"
    variant="outline"
    size="sm"
    :aria-label="$t('links.batch.copy_platform', { platform })"
    :class="copied && `
      text-success
      hover:text-success
    `"
    @click="copyLink"
  >
    <Check v-if="copied" aria-hidden="true" />
    <Copy v-else aria-hidden="true" />
    <span aria-live="polite">{{ copied ? $t('links.batch.copied') : $t('links.batch.copy') }}</span>
  </Button>
</template>
