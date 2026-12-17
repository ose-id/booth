<script setup lang="ts">
import { useRouter } from 'vue-router'
import BrandMark from '@/components/BrandMark.vue'
import HeroSection from '@/components/landing/HeroSection.vue'
import HowItWorks from '@/components/landing/HowItWorks.vue'
import FeatureGrid from '@/components/landing/FeatureGrid.vue'
import SampleResults from '@/components/landing/SampleResults.vue'
import PrivacySection from '@/components/landing/PrivacySection.vue'
import SiteFooter from '@/components/landing/SiteFooter.vue'
import { createSession } from '@/collab/session'

const router = useRouter()

function start() {
  const { kode, kunci } = createSession()
  router.push({ name: 'room', params: { kode, kunci } })
}
</script>

<template>
  <div class="min-h-dvh overflow-x-clip">
    <header class="mx-auto flex h-16 max-w-6xl items-center px-5 sm:h-20 sm:px-8">
      <BrandMark />
    </header>

    <main>
      <HeroSection @start="start" />
      <HowItWorks />
      <FeatureGrid />
      <SampleResults />
      <PrivacySection />
    </main>

    <SiteFooter />
  </div>
</template>
