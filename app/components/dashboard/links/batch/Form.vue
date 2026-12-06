<script setup lang="ts">
import type { Component } from 'vue'
import type { SocialLinkInput, SocialPlatform } from '#shared/utils/social-links'
import type { SocialLinkResult } from '@/composables/useSocialLinkBatch'
import { CheckCircle2, Loader2 } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { FacebookIcon, InstagramIcon, XIcon } from 'vue3-simple-icons'
import { buildSocialLinks, SOCIAL_PLATFORMS, SocialLinkValidationError } from '#shared/utils/social-links'

const props = defineProps<{
  formId: string
  draft: SocialLinkInput
  rows: SocialLinkResult[]
  running: boolean
  submitted: boolean
  successCount: number
}>()
const emit = defineEmits<{
  'create': [input: SocialLinkInput]
  'update:draft': [input: SocialLinkInput]
  'update:valid': [valid: boolean]
}>()
const origin = useRequestURL().origin
const icons: Partial<Record<SocialPlatform, Component>> = {
  x: XIcon,
  facebook: FacebookIcon,
  instagram: InstagramIcon,
}
const attempted = ref(false)
const form = useForm({
  defaultValues: { ...props.draft, platforms: [...props.draft.platforms] },
  onSubmit: ({ value }) => {
    if (!props.submitted && !props.running)
      emit('create', { ...value, platforms: [...value.platforms] })
  },
})
const values = form.useStore(state => state.values)
const validation = computed(() => {
  try {
    return { candidates: buildSocialLinks(values.value), field: undefined }
  }
  catch (error) {
    return {
      candidates: undefined,
      field: error instanceof SocialLinkValidationError ? error.field : 'url',
    }
  }
})
const displayRows = computed(() => props.submitted ? props.rows : validation.value.candidates ?? [])
watch(values, value => emit('update:draft', { ...value, platforms: [...value.platforms] }))
watch(validation, value => emit('update:valid', Boolean(value.candidates)), { immediate: true })

function togglePlatform(id: SocialPlatform, checked: boolean | 'indeterminate') {
  const selected = values.value.platforms.filter(platform => platform !== id)
  form.setFieldValue('platforms', checked === true ? [...selected, id] : selected)
}

function blurField(handleBlur: () => void) {
  handleBlur()
  attempted.value = true
}

function rowStatus(row: typeof displayRows.value[number]) {
  return 'status' in row ? row.status : 'preview'
}

async function submitForm() {
  attempted.value = true
  if (!validation.value.candidates) {
    document.getElementById(`${props.formId}-${validation.value.field}`)?.focus()
    return
  }
  await form.handleSubmit()
}
</script>

<template>
  <form :id="formId" class="w-full space-y-6 px-1" :aria-busy="running" @submit.prevent="submitForm">
    <fieldset :disabled="running || submitted" class="space-y-5">
      <FieldGroup>
        <form.Field v-slot="{ field }" name="url">
          <Field>
            <FieldLabel :for="`${formId}-url`">
              {{ $t('links.batch.article_url') }}
            </FieldLabel>
            <Input
              :id="`${formId}-url`"
              :model-value="field.state.value"
              name="url"
              inputmode="url"
              placeholder="https://esportspulse.com/article/"
              autocomplete="off"
              :aria-invalid="attempted && validation.field === 'url'"
              @blur="blurField(field.handleBlur)"
              @input="field.handleChange(($event.target as HTMLInputElement).value)"
            />
          </Field>
        </form.Field>
        <div
          class="
            grid gap-4
            sm:grid-cols-2
          "
        >
          <form.Field v-slot="{ field }" name="slug">
            <Field>
              <FieldLabel :for="`${formId}-slug`">
                {{ $t('links.batch.base_slug') }}
              </FieldLabel>
              <Input
                :id="`${formId}-slug`"
                :model-value="field.state.value"
                name="slug"
                placeholder="worlds"
                autocomplete="off"
                autocapitalize="none"
                :spellcheck="false"
                :aria-invalid="attempted && validation.field === 'slug'"
                @blur="blurField(field.handleBlur)"
                @input="field.handleChange(($event.target as HTMLInputElement).value)"
              />
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="campaign">
            <Field>
              <FieldLabel :for="`${formId}-campaign`">
                {{ $t('links.batch.campaign') }}
              </FieldLabel>
              <Input
                :id="`${formId}-campaign`"
                :model-value="field.state.value"
                name="campaign"
                :placeholder="values.slug || 'worlds'"
                autocomplete="off"
                @blur="field.handleBlur"
                @input="field.handleChange(($event.target as HTMLInputElement).value)"
              />
            </Field>
          </form.Field>
        </div>
        <FieldDescription>{{ $t('links.batch.utm_hint') }}</FieldDescription>
        <Field>
          <FieldLabel>{{ $t('links.batch.platforms') }}</FieldLabel>
          <div
            :id="`${formId}-platforms`" class="
              grid grid-cols-2 gap-3
              md:grid-cols-4
            " tabindex="-1"
          >
            <FieldLabel v-for="platform in SOCIAL_PLATFORMS" :key="platform.id" :for="`${formId}-${platform.id}`">
              <Field orientation="horizontal" :data-disabled="running || submitted">
                <Checkbox
                  :id="`${formId}-${platform.id}`"
                  :model-value="values.platforms.includes(platform.id)"
                  :disabled="running || submitted"
                  @update:model-value="togglePlatform(platform.id, $event)"
                />
                <FieldTitle class="flex items-center gap-2">
                  <img
                    v-if="platform.id === 'linkedin'" src="/icons/linkedin.svg" class="
                      size-5 shrink-0
                      dark:invert
                    " alt=""
                  >
                  <component
                    :is="icons[platform.id]" v-else class="size-5 shrink-0" aria-hidden="true"
                  />
                  {{ platform.name }}
                </FieldTitle>
              </Field>
            </FieldLabel>
          </div>
        </Field>
      </FieldGroup>
    </fieldset>

    <p
      v-if="attempted && validation.field" role="alert" class="
        text-sm text-destructive
      "
    >
      {{ $t(`links.batch.invalid_${validation.field}`) }}
    </p>

    <section class="space-y-3 border-t pt-5" :aria-label="$t('links.batch.results')">
      <h3 class="flex items-center gap-2 font-medium" aria-live="polite">
        <Loader2
          v-if="running" class="
            size-5
            motion-safe:animate-spin
          " aria-hidden="true"
        />
        <CheckCircle2 v-else-if="successCount" class="size-5 text-success" aria-hidden="true" />
        {{ running ? $t('links.batch.generating') : submitted ? $t('links.batch.generated', { count: successCount }) : $t('links.batch.preview') }}
      </h3>
      <p v-if="!displayRows.length" class="text-sm text-muted-foreground">
        {{ $t('links.batch.preview_hint') }}
      </p>
      <div v-else class="divide-y">
        <div
          v-for="row in displayRows" :key="row.platform" class="
            grid grid-cols-[1fr_auto] items-start gap-3 py-3
            sm:grid-cols-[8rem_minmax(0,1fr)_auto]
          "
        >
          <div class="flex items-center gap-2">
            <img
              v-if="row.platform === 'linkedin'" src="/icons/linkedin.svg" class="
                size-6 shrink-0
                dark:invert
              " alt=""
            >
            <component :is="icons[row.platform]" v-else class="size-6 shrink-0" aria-hidden="true" />
            <span class="text-sm font-medium">{{ row.name }}</span>
          </div>
          <div
            class="
              col-span-2 min-w-0 space-y-1
              sm:col-span-1
            "
          >
            <p class="text-sm break-all select-text">
              {{ origin }}/{{ row.slug }}
            </p>
            <details class="text-xs text-muted-foreground">
              <summary class="cursor-pointer">
                {{ $t('links.batch.destination') }}
              </summary>
              <p class="pt-1 break-all select-text">
                {{ row.url }}
              </p>
            </details>
            <p
              v-if="'error' in row && row.error" role="alert" class="
                text-sm text-destructive
              "
            >
              {{ $t(`links.batch.${row.error}`) }}
            </p>
          </div>
          <div
            class="
              col-start-2 row-start-1 justify-self-end
              sm:col-start-3
            "
          >
            <DashboardLinksBatchCopyButton v-if="rowStatus(row) === 'success'" :url="`${origin}/${row.slug}`" :platform="row.name" />
            <span v-else class="text-xs text-muted-foreground" aria-live="polite">{{ $t(`links.batch.status_${rowStatus(row)}`) }}</span>
          </div>
        </div>
      </div>
    </section>
  </form>
</template>
