<template>
  <div class="register">
    <div class="container">
      <div class="register-card">
        <h2>Đăng Ký Tài Khoản</h2>
        <p>Tạo tài khoản để sử dụng dịch vụ thư viện</p>

        <div v-if="error" class="alert alert-danger">{{ error }}</div>
        <div v-if="success" class="alert alert-success">{{ success }}</div>

        <form @submit.prevent="handleRegister">
          <div class="form-row">
            <div class="form-group">
              <label for="hoLot">Họ lót:</label>
              <input
                type="text"
                id="hoLot"
                v-model="form.HoLot"
                class="form-control"
                required
              />
            </div>
            <div class="form-group">
              <label for="ten">Tên:</label>
              <input
                type="text"
                id="ten"
                v-model="form.Ten"
                class="form-control"
                required
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="ngaySinh">Ngày sinh:</label>
              <input
                type="date"
                id="ngaySinh"
                v-model="form.NgaySinh"
                class="form-control"
                required
              />
            </div>
            <div class="form-group">
              <label for="phai">Giới tính:</label>
              <select
                id="phai"
                v-model="form.Phai"
                class="form-control"
                required
              >
                <option value="">Chọn giới tính</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="email">Email:</label>
            <input
              type="email"
              id="email"
              v-model="form.Email"
              class="form-control"
              required
            />
          </div>

          <div class="form-group">
            <label for="dienThoai">Điện thoại:</label>
            <input
              type="tel"
              id="dienThoai"
              v-model="form.DienThoai"
              class="form-control"
              pattern="[0-9]{10,11}"
              required
            />
          </div>

          <div class="form-group">
            <label for="diaChi">Địa chỉ:</label>
            <textarea
              id="diaChi"
              v-model="form.DiaChi"
              class="form-control"
              rows="2"
              required
            ></textarea>
          </div>

          <div class="form-group">
            <label for="password">Mật khẩu:</label>
            <input
              type="password"
              id="password"
              v-model="form.Password"
              class="form-control"
              minlength="6"
              required
            />
          </div>

          <div class="form-group">
            <label for="confirmPassword">Xác nhận mật khẩu:</label>
            <input
              type="password"
              id="confirmPassword"
              v-model="confirmPassword"
              class="form-control"
              required
            />
          </div>

          <button type="submit" class="btn btn-success" :disabled="loading">
            {{ loading ? 'Đang đăng ký...' : 'Đăng Ký' }}
          </button>
        </form>

        <div class="register-footer">
          <p>Đã có tài khoản? <router-link to="/login">Đăng nhập ngay</router-link></p>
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
  name: 'Register',
  setup() {
    const router = useRouter()
    const authStore = useAuthStore()
    
    const form = ref({
      HoLot: '',
      Ten: '',
      NgaySinh: '',
      Phai: '',
      Email: '',
      DienThoai: '',
      DiaChi: '',
      Password: ''
    })
    
    const confirmPassword = ref('')
    const error = ref('')
    const success = ref('')
    const loading = ref(false)

    const handleRegister = async () => {
      if (form.value.Password !== confirmPassword.value) {
        error.value = 'Mật khẩu xác nhận không khớp'
        return
      }

      loading.value = true
      error.value = ''
      success.value = ''

      const result = await authStore.register(form.value)

      loading.value = false

      if (result.success) {
        success.value = 'Đăng ký thành công! Đang chuyển hướng...'
        setTimeout(() => {
          router.push('/')
        }, 2000)
      } else {
        error.value = result.error
      }
    }

    return {
      form,
      confirmPassword,
      error,
      success,
      loading,
      handleRegister
    }
  }
}
</script>

<style scoped>
.register {
  padding: 2rem 0;
}

.register-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  padding: 2rem;
  max-width: 600px;
  margin: 0 auto;
}

.register-card h2 {
  text-align: center;
  margin-bottom: 0.5rem;
  color: #333;
}

.register-card p {
  text-align: center;
  margin-bottom: 2rem;
  color: #666;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

@media (max-width: 600px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}

.btn-success {
  width: 100%;
  margin-top: 1rem;
}

.register-footer {
  text-align: center;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #eee;
}

.register-footer a {
  color: #007bff;
  text-decoration: none;
}

.register-footer a:hover {
  text-decoration: underline;
}

textarea.form-control {
  resize: vertical;
}
</style>