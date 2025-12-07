<template>
  <div class="dashboard">
    <div class="container">
      <div class="dashboard-header">
        <h1>Trang Chủ Quản Trị</h1>
        <p>Tổng quan hệ thống quản lý thư viện</p>
      </div>

      <!-- Statistics Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon books">📖</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.totalBooks || 0 }}</div>
            <div class="stat-label">Tổng Số Sách</div>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon users">👥</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.totalReaders || 0 }}</div>
            <div class="stat-label">Độc Giả</div>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon pending">⏳</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.pendingRequests || 0 }}</div>
            <div class="stat-label">Chờ Duyệt</div>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon active">📆</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.activeBorrows || 0 }}</div>
            <div class="stat-label">Đang Mượn</div>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon overdue">⚠️</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.overdueBorrows || 0 }}</div>
            <div class="stat-label">Quá Hạn</div>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon completed">✅</div>
          <div class="stat-content">
            <div class="stat-number">{{ stats.completedBorrows || 0 }}</div>
            <div class="stat-label">Đã Trả</div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Tính Năng Nhanh</h2>
        <div class="actions-grid">
          <router-link to="/books" class="action-card">
            <div class="action-icon">📖</div>
            <h3>Quản Lý Sách</h3>
            <p>Thêm, sửa, xóa thông tin sách</p>
          </router-link>
          
          <router-link to="/borrowing" class="action-card">
            <div class="action-icon">📋</div>
            <h3>Quản Lý Mượn Sách</h3>
            <p>Duyệt yêu cầu, quản lý trả sách</p>
          </router-link>
          
          <router-link to="/users" class="action-card">
            <div class="action-icon">👥</div>
            <h3>Quản Lý Độc Giả</h3>
            <p>Xem thông tin độc giả</p>
          </router-link>
          
          <router-link to="/publishers" class="action-card">
            <div class="action-icon">🏢</div>
            <h3>Nhà Xuất Bản</h3>
            <p>Quản lý thông tin nhà xuất bản</p>
          </router-link>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="recent-activity" v-if="recentActivity.length > 0">
        <h2>Hoạt Động Gần Đây</h2>
        <div class="activity-list">
          <div v-for="activity in recentActivity" :key="activity._id" class="activity-item">
            <div class="activity-info">
              <strong>{{ activity.MaDocGia?.HoLot }} {{ activity.MaDocGia?.Ten }}</strong>
              <span class="activity-action">mượn sách</span>
              <span class="activity-book">"{{ activity.MaSach?.TenSach }}"</span>
            </div>
            <div class="activity-meta">
              <span :class="['status-badge', getStatusClass(activity.TrangThai)]">
                {{ activity.TrangThai }}
              </span>
              <span class="activity-time">{{ formatTimeAgo(activity.createdAt) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Dashboard',
  setup() {
    const stats = ref({})
    const recentActivity = ref([])
    const loading = ref(true)

    const loadDashboardData = async () => {
      try {
        const [statsResponse, booksResponse, usersResponse] = await Promise.all([
          axios.get('/borrowing/admin/stats'),
          axios.get('/books/admin/all?limit=1'),
          axios.get('/users/readers?limit=1')
        ])

        stats.value = {
          ...statsResponse.data.statistics,
          totalBooks: booksResponse.data.pagination?.totalBooks || 0,
          totalReaders: usersResponse.data.pagination?.totalReaders || 0
        }

        recentActivity.value = statsResponse.data.recentActivity || []
      } catch (error) {
        console.error('Load dashboard data error:', error)
      } finally {
        loading.value = false
      }
    }

    const getStatusClass = (status) => {
      const classes = {
        'Chờ duyệt': 'warning',
        'Đang mượn': 'primary',
        'Đã trả': 'success',
        'Quá hạn': 'danger',
        'Từ chối': 'danger'
      }
      return classes[status] || 'secondary'
    }

    const formatTimeAgo = (dateString) => {
      const now = new Date()
      const date = new Date(dateString)
      const diffMs = now - date
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
      const diffMinutes = Math.floor(diffMs / (1000 * 60))

      if (diffDays > 0) return `${diffDays} ngày trước`
      if (diffHours > 0) return `${diffHours} giờ trước`
      if (diffMinutes > 0) return `${diffMinutes} phút trước`
      return 'Vừa xong'
    }

    onMounted(() => {
      loadDashboardData()
    })

    return {
      stats,
      recentActivity,
      loading,
      getStatusClass,
      formatTimeAgo
    }
  }
}
</script>

<style scoped>
.dashboard-header {
  text-align: center;
  margin-bottom: 3rem;
}

.dashboard-header h1 {
  color: #333;
  margin-bottom: 0.5rem;
}

.dashboard-header p {
  color: #666;
  font-size: 1.1rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 3rem;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 2.5rem;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
}

.stat-icon.books { background-color: #e3f2fd; }
.stat-icon.users { background-color: #f3e5f5; }
.stat-icon.pending { background-color: #fff3e0; }
.stat-icon.active { background-color: #e8f5e8; }
.stat-icon.overdue { background-color: #ffebee; }
.stat-icon.completed { background-color: #e0f2f1; }

.stat-number {
  font-size: 2rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 0.25rem;
}

.stat-label {
  color: #666;
  font-size: 0.9rem;
}

.quick-actions {
  margin-bottom: 3rem;
}

.quick-actions h2 {
  text-align: center;
  margin-bottom: 2rem;
  color: #333;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.action-card {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  text-decoration: none;
  color: inherit;
  transition: all 0.3s;
  text-align: center;
}

.action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.15);
}

.action-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.action-card h3 {
  margin-bottom: 0.5rem;
  color: #333;
}

.action-card p {
  color: #666;
  font-size: 0.9rem;
  margin: 0;
}

.recent-activity {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.recent-activity h2 {
  margin-bottom: 1.5rem;
  color: #333;
}

.activity-list {
  space-y: 1rem;
}

.activity-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 0;
  border-bottom: 1px solid #eee;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-info {
  flex: 1;
}

.activity-action {
  color: #666;
  margin: 0 0.5rem;
}

.activity-book {
  color: #007bff;
  font-weight: 500;
}

.activity-meta {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-shrink: 0;
}

.activity-time {
  color: #999;
  font-size: 0.85rem;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: bold;
}

.status-badge.warning { background-color: #fff3cd; color: #856404; }
.status-badge.primary { background-color: #cce7ff; color: #004085; }
.status-badge.success { background-color: #d4edda; color: #155724; }
.status-badge.danger { background-color: #f8d7da; color: #721c24; }
</style>