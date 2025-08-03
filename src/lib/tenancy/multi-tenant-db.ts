import mongoose from 'mongoose'
import { TenantConfigService } from './tenant-config'

export class MultiTenantDatabase {
  private static connections: Map<string, mongoose.Mongoose> = new Map()

  /**
   * Get database connection for specific tenant
   */
  static async getConnection(tenantId: string): Promise<mongoose.Mongoose | null> {
    // Return cached connection if exists
    if (this.connections.has(tenantId)) {
      const connection = this.connections.get(tenantId)!
      if (connection.connection.readyState === 1) { // Connected
        return connection
      } else {
        // Connection is not ready, remove from cache
        this.connections.delete(tenantId)
      }
    }

    // Get tenant configuration
    const config = TenantConfigService.getTenantConfig(tenantId)
    if (!config) {
      console.error(`❌ Tenant configuration not found for: ${tenantId}`)
      return null
    }

    try {
      // Create new connection for tenant
      const connection = await mongoose.createConnection(config.database.uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        dbName: config.database.name
      })

      // Cache the connection
      this.connections.set(tenantId, connection)
      
      console.log(`🔧 Created database connection for tenant: ${tenantId} (${config.name})`)
      return connection
    } catch (error) {
      console.error(`❌ Failed to create database connection for tenant ${tenantId}:`, error)
      return null
    }
  }

  /**
   * Get model for specific tenant
   */
  static async getModel<T extends mongoose.Document>(
    tenantId: string,
    modelName: string,
    schema: mongoose.Schema
  ): Promise<mongoose.Model<T> | null> {
    const connection = await this.getConnection(tenantId)
    if (!connection) {
      return null
    }

    // Check if model already exists on this connection
    if (connection.models[modelName]) {
      return connection.models[modelName] as mongoose.Model<T>
    }

    // Create new model for this connection
    const model = connection.model<T>(modelName, schema)
    console.log(`🔧 Created model ${modelName} for tenant: ${tenantId}`)
    
    return model
  }

  /**
   * Close all database connections
   */
  static async closeAllConnections(): Promise<void> {
    const closePromises = Array.from(this.connections.values()).map(connection => 
      connection.close()
    )
    
    await Promise.all(closePromises)
    this.connections.clear()
    console.log('🧹 Closed all database connections')
  }

  /**
   * Close connection for specific tenant
   */
  static async closeConnection(tenantId: string): Promise<void> {
    const connection = this.connections.get(tenantId)
    if (connection) {
      await connection.close()
      this.connections.delete(tenantId)
      console.log(`🧹 Closed database connection for tenant: ${tenantId}`)
    }
  }

  /**
   * Get connection status for all tenants
   */
  static getConnectionStatus(): Record<string, { connected: boolean; database: string }> {
    const status: Record<string, { connected: boolean; database: string }> = {}
    
    for (const [tenantId, connection] of this.connections.entries()) {
      const config = TenantConfigService.getTenantConfig(tenantId)
      status[tenantId] = {
        connected: connection.connection.readyState === 1,
        database: config?.database.name || 'unknown'
      }
    }
    
    return status
  }

  /**
   * Clear connection cache (useful for testing or when configurations change)
   */
  static clearCache(): void {
    this.connections.clear()
    console.log('🧹 Cleared database connection cache')
  }
} 