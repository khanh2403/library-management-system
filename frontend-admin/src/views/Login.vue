<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <h1>📊 Quản Trị Thư Viện</h1>
          <h2>Đăng Nhập</h2>
          <p>Chỉ dành cho quản trị viên và nhân viên</p>
        </div>

        <div v-if="error" class="alert alert-danger">{{ error }}</div>

        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label for="msnv">Mã số nhân viên (MSNV):</label>
            <input
              type="text"
              id="msnv"
              v-model="form.MSNV"
              class="form-control"
              placeholder="Nhập MSNV"
              required
            />
          </div>

          <div class="form-group">
            <label for="password">Mật khẩu:</label>
            <input
              type="password"
              id="password"
              v-model="form.password"
              class="form-control"
              placeholder="Nhập mật khẩu"
              required
            />
          </div>

          <button type="submit" class="btn btn-primary btn-login" :disabled="loading">
            {{ loading ? 'Đang đăng nhập...' : 'Đăng Nhập' }}
          </button>
        </form>

        <div class="login-footer">
          <small>Liên hệ quản trị hệ thống nếu quên thông tin đăng nhập</small>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

export default {
  name: 'Login',
  setup() {
    const router = useRouter()
    const authStore = useAuthStore()
    
    const form = ref({
      MSNV: '',
      password: ''
    })
    
    const error = ref('')
    const loading = ref(false)

    const handleLogin = async () => {
      loading.value = true
      error.value = ''

      const result = await authStore.login(form.value)

      loading.value = false

      if (result.success) {
        router.push('/')
      } else {
        error.value = result.error
      }
    }

    return {
      form,
      error,
      loading,
      handleLogin
    }
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.login-container {
  width: 100%;
  max-width: 400px;
}

.login-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
  overflow: hidden;
}

.login-header {
  background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
  color: white;
  padding: 2rem;
  text-align: center;
}

.login-header h1 {
  margin-bottom: 0.5rem;
  font-size: 1.8rem;
}

.login-header h2 {
  margin-bottom: 0.5rem;
  font-size: 1.3rem;
  font-weight: 500;
}

.login-header p {
  margin: 0;
  opacity: 0.9;
  font-size: 0.9rem;
}

.login-card form {
  padding: 2rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-control {
  font-size: 16px;
  padding: 12px;
}

.btn-login {
  width: 100%;
  padding: 12px;
  font-size: 16px;
  font-weight: 500;
}

.login-footer {
  padding: 1rem 2rem 2rem;
  text-align: center;
  color: #6c757d;
}
</style>