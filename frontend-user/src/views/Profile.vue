<template>
  <div class="profile">
    <div class="container">
      <div class="profile-card">
        <div class="profile-header">
          <h1>Hồ Sơ Cá Nhân</h1>
          <p>Quản lý thông tin tài khoản của bạn</p>
        </div>

        <div v-if="message" :class="['alert', message.type === 'success' ? 'alert-success' : 'alert-danger']">
          {{ message.text }}
        </div>

        <form @submit.prevent="updateProfile">
          <div class="form-section">
            <h3>Thông Tin Cá Nhân</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label for="maDocGia">Mã độc giả:</label>
                <input
                  type="text"
                  id="maDocGia"
                  :value="user?.MaDocGia"
                  class="form-control"
                  readonly
                />
                <small class="form-text">Mã độc giả không thể thay đổi</small>
              </div>
            </div>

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
                  :value="formatDateForInput(user?.NgaySinh)"
                  class="form-control"
                  readonly
                />
                <small class="form-text">Ngày sinh không thể thay đổi</small>
              </div>
              <div class="form-group">
                <label for="phai">Giới tính:</label>
                <input
                  type="text"
                  id="phai"
                  :value="user?.Phai"
                  class="form-control"
                  readonly
                />
                <small class="form-text">Giới tính không thể thay đổi</small>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Thông Tin Liên Hệ</h3>
            
            <div class="form-group">
              <label for="email">Email:</label>
              <input
                type="email"
                id="email"
                :value="user?.Email"
                class="form-control"
                readonly
              />
              <small class="form-text">Email không thể thay đổi</small>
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
                rows="3"
                required
              ></textarea>
            </div>
          </div>

          <div class="form-section">
            <h3>Thông Tin Tài Khoản</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label>Ngày đăng ký:</label>
                <input
                  type="text"
                  :value="formatDate(user?.NgayDangKy)"
                  class="form-control"
                  readonly
                />
              </div>
              <div class="form-group">
                <label>Trạng thái:</label>
                <span :class="['status-badge', user?.isActive ? 'active' : 'inactive']">
                  {{ user?.isActive ? 'Hoạt động' : 'Ngừng hoạt động' }}
                </span>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? 'Đang cập nhật...' : 'Cập Nhật Thông Tin' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Statistics Card -->
      <div class="stats-card">
        <h3>Thống Kê Mượn Sách</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-number">{{ stats.total || 0 }}</div>
            <div class="stat-label">Tổng số lần mượn</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.borrowing || 0 }}</div>
            <div class="stat-label">Đang mượn</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.returned || 0 }}</div>
            <div class="stat-label">Đã trả</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.overdue || 0 }}</div>
            <div class="stat-label">Quá hạn</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import axios from 'axios'

export default {
  name: 'Profile',
  setup() {
    const authStore = useAuthStore()
    
    const form = ref({
      HoLot: '',
      Ten: '',
      DienThoai: '',
      DiaChi: ''
    })
    
    const loading = ref(false)
    const message = ref(null)
    const stats = ref({})
    
    const user = computed(() => authStore.user)

    const loadProfile = () => {
      if (user.value) {
        form.value = {
          HoLot: user.value.HoLot || '',
          Ten: user.value.Ten || '',
          DienThoai: user.value.DienThoai || '',
          DiaChi: user.value.DiaChi || ''
        }
      }
    }

    const loadStats = async () => {
      try {
        const response = await axios.get('/borrowing/my-history', { params: { limit: 1000 } })
        const history = response.data.borrowHistory

        stats.value = {
          total: history.length,
          borrowing: history.filter(h => h.TrangThai === 'Đang mượn').length,
          returned: history.filter(h => h.TrangThai === 'Đã trả').length,
          overdue: history.filter(h => h.TrangThai === 'Quá hạn').length
        }
      } catch (error) {
        console.error('Load stats error:', error)
      }
    }

    const updateProfile = async () => {
      loading.value = true
      message.value = null

      const result = await authStore.updateProfile(form.value)

      loading.value = false

      if (result.success) {
        message.value = {
          type: 'success',
          text: 'Cập nhật thông tin thành công!'
        }
      } else {
        message.value = {
          type: 'error',
          text: result.error
        }
      }

      // Clear message after 5 seconds
      setTimeout(() => {
        message.value = null
      }, 5000)
    }

    const formatDate = (dateString) => {
      if (!dateString) return ''
      return new Date(dateString).toLocaleDateString('vi-VN')
    }

    const formatDateForInput = (dateString) => {
      if (!dateString) return ''
      return new Date(dateString).toISOString().split('T')[0]
    }

    onMounted(() => {
      loadProfile()
      loadStats()
    })

    // Watch for user changes
    const stopWatching = authStore.$subscribe(() => {
      loadProfile()
    })

    return {
      user,
      form,
      loading,
      message,
      stats,
      updateProfile,
      formatDate,
      formatDateForInput
    }
  }
}
</script>

<style scoped>
.profile {
  padding: 2rem 0;
}

.profile-card,
.stats-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
}

.profile-header {
  text-align: center;
  padding: 2rem 2rem 1rem;
  border-bottom: 1px solid #eee;
}

.profile-header h1 {
  margin-bottom: 0.5rem;
  color: #333;
}

.profile-header p {
  color: #666;
  margin: 0;
}

.form-section {
  padding: 2rem;
  border-bottom: 1px solid #eee;
}

.form-section:last-child {
  border-bottom: none;
}

.form-section h3 {
  margin-bottom: 1.5rem;
  color: #333;
  font-size: 1.2rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}

.form-group {
  margin-bottom: 1rem;
}

.form-text {
  color: #6c757d;
  font-size: 0.85rem;
  margin-top: 0.25rem;
}

.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: bold;
  margin-top: 0.5rem;
}

.status-badge.active {
  background-color: #d4edda;
  color: #155724;
}

.status-badge.inactive {
  background-color: #f8d7da;
  color: #721c24;
}

.form-actions {
  padding: 2rem;
  text-align: center;
}

.stats-card {
  padding: 2rem;
}

.stats-card h3 {
  text-align: center;
  margin-bottom: 2rem;
  color: #333;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.stat-item {
  text-align: center;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.stat-number {
  font-size: 2rem;
  font-weight: bold;
  color: #007bff;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #666;
  font-size: 0.9rem;
}

textarea.form-control {
  resize: vertical;
  min-height: 80px;
}
</style>