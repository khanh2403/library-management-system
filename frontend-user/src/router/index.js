import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";

const routes = [
  {
    path: "/",
    name: "Home",
    component: () => import("../views/Home.vue"),
  },
  {
    path: "/login",
    name: "Login",
    component: () => import("../views/Login.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/register",
    name: "Register",
    component: () => import("../views/Register.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/books",
    name: "Books",
    component: () => import("../views/Books.vue"),
  },
  {
    path: "/books/:id",
    name: "BookDetail",
    component: () => import("../views/BookDetail.vue"),
  },
  {
    path: "/my-books",
    name: "MyBooks",
    component: () => import("../views/MyBooks.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/profile",
    name: "Profile",
    component: () => import("../views/Profile.vue"),
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore();

  if (to.meta.requiresAuth) {
    const isAuthenticated = await authStore.checkAuth();
    if (!isAuthenticated) {
      next("/login");
      return;
    }
  }

  if (to.meta.requiresGuest && authStore.isAuthenticated) {
    next("/");
    return;
  }

  next();
});

export default router;
