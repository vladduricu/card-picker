import { createRouter, createWebHistory } from 'vue-router'
import HomeView   from '../views/HomeView.vue'
import FilterView from '../views/FilterView.vue'
import DrawView   from '../views/DrawView.vue'
import RevealView from '../views/RevealView.vue'
import AdminView  from '../views/AdminView.vue'

const routes = [
  { path: '/',       component: HomeView   },
  { path: '/filter', component: FilterView },
  { path: '/draw',   component: DrawView   },
  { path: '/reveal', component: RevealView },
  { path: '/admin',  component: AdminView  },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
