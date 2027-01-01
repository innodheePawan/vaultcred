-- CreateTable
CREATE TABLE `users` (
    `user_id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NULL,
    `full_name` VARCHAR(191) NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'USER',
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `profile_image` LONGTEXT NULL,
    `failed_attempts` INTEGER NOT NULL DEFAULT 0,
    `lock_expires_at` DATETIME(3) NULL,
    `requires_captcha` BOOLEAN NOT NULL DEFAULT false,
    `invite_token` VARCHAR(191) NULL,
    `invite_expires` DATETIME(3) NULL,
    `two_factor_secret` TEXT NULL,
    `two_factor_enabled` BOOLEAN NOT NULL DEFAULT false,
    `login_method` VARCHAR(191) NOT NULL DEFAULT 'PASSWORD',
    `is_external` BOOLEAN NOT NULL DEFAULT false,
    `vendor_name` VARCHAR(191) NULL,
    `external_access_type` VARCHAR(191) NULL,
    `access_expires_at` DATETIME(3) NULL,
    `allowed_categories` TEXT NULL,
    `allowed_environments` TEXT NULL,
    `allowed_credential_ids` TEXT NULL,
    `mute_expiry_alerts` BOOLEAN NOT NULL DEFAULT false,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `last_login` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_ip_blocks` (
    `ip_security_id` VARCHAR(191) NOT NULL,
    `ip_address` VARCHAR(191) NOT NULL,
    `failed_attempts` INTEGER NOT NULL DEFAULT 0,
    `blocked_until` DATETIME(3) NULL,
    `block_count_24h` INTEGER NOT NULL DEFAULT 0,
    `total_block_count` INTEGER NOT NULL DEFAULT 0,
    `last_block_at` DATETIME(3) NULL,
    `is_permanent_block` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `security_ip_blocks_ip_address_key`(`ip_address`),
    PRIMARY KEY (`ip_security_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_invites` (
    `invite_id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `invite_token` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'USER',
    `expires_at` DATETIME(3) NOT NULL,
    `invited_by` VARCHAR(191) NOT NULL,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `accepted` BOOLEAN NOT NULL DEFAULT false,
    `acceptedAt` DATETIME(3) NULL,
    `target_group_ids` TEXT NULL,
    `target_scoped_categories` TEXT NULL,
    `target_scoped_environments` TEXT NULL,
    `is_external` BOOLEAN NOT NULL DEFAULT false,
    `vendor_name` VARCHAR(191) NULL,
    `external_access_type` VARCHAR(191) NULL,
    `access_expires_at` DATETIME(3) NULL,
    `target_credential_ids` TEXT NULL,
    `login_method` VARCHAR(191) NOT NULL DEFAULT 'PASSWORD',

    UNIQUE INDEX `user_invites_invite_token_key`(`invite_token`),
    PRIMARY KEY (`invite_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_user_groups` (
    `group_id` VARCHAR(191) NOT NULL,
    `group_name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `is_system` BOOLEAN NOT NULL DEFAULT false,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_on` DATETIME(3) NOT NULL,

    UNIQUE INDEX `iam_user_groups_group_name_key`(`group_name`),
    PRIMARY KEY (`group_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_user_group_mapping` (
    `user_id` VARCHAR(191) NOT NULL,
    `group_id` VARCHAR(191) NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `assigned_by` VARCHAR(191) NULL,
    `scoped_categories` TEXT NULL,
    `scoped_environments` TEXT NULL,

    PRIMARY KEY (`user_id`, `group_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_access_groups` (
    `access_group_id` VARCHAR(191) NOT NULL,
    `access_group_name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_on` DATETIME(3) NOT NULL,

    UNIQUE INDEX `iam_access_groups_access_group_name_key`(`access_group_name`),
    PRIMARY KEY (`access_group_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_user_group_access` (
    `user_group_id` VARCHAR(191) NOT NULL,
    `access_group_id` VARCHAR(191) NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`user_group_id`, `access_group_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_access_group_policy` (
    `policy_id` VARCHAR(191) NOT NULL,
    `access_group_id` VARCHAR(191) NOT NULL,
    `feature_key` VARCHAR(191) NULL,
    `category` VARCHAR(191) NULL,
    `environment` VARCHAR(191) NULL,
    `permission` VARCHAR(191) NOT NULL,

    INDEX `iam_access_group_policy_feature_key_idx`(`feature_key`),
    UNIQUE INDEX `iam_access_group_policy_access_group_id_feature_key_key`(`access_group_id`, `feature_key`),
    PRIMARY KEY (`policy_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `iam_features` (
    `feature_id` VARCHAR(191) NOT NULL,
    `feature_key` VARCHAR(191) NOT NULL,
    `module` VARCHAR(191) NOT NULL,
    `submodule` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `iam_features_feature_key_key`(`feature_key`),
    INDEX `iam_features_is_active_idx`(`is_active`),
    PRIMARY KEY (`feature_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credential_master` (
    `credential_id` VARCHAR(191) NOT NULL,
    `credential_name` VARCHAR(191) NOT NULL,
    `credential_type` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NULL,
    `environment` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `description` TEXT NULL,
    `expiry_date` DATETIME(3) NULL,
    `is_personal` BOOLEAN NOT NULL DEFAULT false,
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_by` VARCHAR(191) NOT NULL,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_modified_by` VARCHAR(191) NOT NULL,
    `last_modified_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `credential_master_credential_type_idx`(`credential_type`),
    INDEX `credential_master_status_idx`(`status`),
    INDEX `credential_master_category_environment_idx`(`category`, `environment`),
    INDEX `credential_master_created_on_idx`(`created_on`),
    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_password` (
    `credential_id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `password_encrypted` TEXT NOT NULL,
    `host` VARCHAR(191) NULL,
    `port` INTEGER NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_api_oauth` (
    `credential_id` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NULL,
    `client_secret_encrypted` TEXT NULL,
    `api_key_encrypted` TEXT NULL,
    `token_url` VARCHAR(191) NULL,
    `auth_url` VARCHAR(191) NULL,
    `scope` TEXT NULL,
    `grant_type` ENUM('client_credentials') NOT NULL DEFAULT 'client_credentials',
    `grant_type_transmission` ENUM('body', 'url') NOT NULL DEFAULT 'body',
    `client_authentication` ENUM('header', 'body') NOT NULL DEFAULT 'header',
    `content_type` ENUM('application_x_www_form_urlencoded', 'application_json') NOT NULL DEFAULT 'application_x_www_form_urlencoded',
    `resource` VARCHAR(191) NULL,
    `audience` VARCHAR(191) NULL,
    `custom_parameters` TEXT NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_key_cert` (
    `credential_id` VARCHAR(191) NOT NULL,
    `key_type` VARCHAR(191) NOT NULL,
    `key_format` VARCHAR(191) NULL,
    `public_key` TEXT NULL,
    `public_key_filename` VARCHAR(191) NULL,
    `private_key_encrypted` TEXT NULL,
    `private_key_filename` VARCHAR(191) NULL,
    `passphrase_encrypted` TEXT NULL,
    `certificate_file` TEXT NULL,
    `certificate_chain` TEXT NULL,
    `issuer` VARCHAR(191) NULL,
    `subject` VARCHAR(191) NULL,
    `algorithm` VARCHAR(191) NULL,
    `key_size` INTEGER NULL,
    `valid_from` DATETIME(3) NULL,
    `valid_to` DATETIME(3) NULL,
    `fingerprint` VARCHAR(191) NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_token` (
    `credential_id` VARCHAR(191) NOT NULL,
    `token_encrypted` TEXT NOT NULL,
    `token_type` VARCHAR(191) NULL,
    `issuer` VARCHAR(191) NULL,
    `audience` VARCHAR(191) NULL,
    `issued_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_file` (
    `credential_id` VARCHAR(191) NOT NULL,
    `file_name` VARCHAR(191) NULL,
    `file_path` VARCHAR(191) NOT NULL,
    `file_type` VARCHAR(191) NULL,
    `file_password_encrypted` TEXT NULL,
    `file_content` LONGTEXT NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cred_secure_note` (
    `credential_id` VARCHAR(191) NOT NULL,
    `note_encrypted` LONGTEXT NOT NULL,

    PRIMARY KEY (`credential_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_log` (
    `audit_id` VARCHAR(191) NOT NULL,
    `credential_id` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `old_value` TEXT NULL,
    `new_value` TEXT NULL,
    `performed_by` VARCHAR(191) NULL,
    `performed_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ip_address` VARCHAR(191) NULL,
    `api_client_id` VARCHAR(191) NULL,

    INDEX `audit_log_credential_id_idx`(`credential_id`),
    INDEX `audit_log_performed_by_idx`(`performed_by`),
    INDEX `audit_log_api_client_id_idx`(`api_client_id`),
    PRIMARY KEY (`audit_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expiry_notification` (
    `notification_id` VARCHAR(191) NOT NULL,
    `credential_id` VARCHAR(191) NOT NULL,
    `notify_before_days` INTEGER NOT NULL,
    `last_notified` DATETIME(3) NULL,

    PRIMARY KEY (`notification_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_settings` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `application_name` VARCHAR(191) NOT NULL DEFAULT 'CRED Secure',
    `company_name` VARCHAR(191) NOT NULL DEFAULT 'Innodhee Services Pvt Ltd',
    `logo_url` LONGTEXT NULL,
    `theme_color` VARCHAR(191) NULL,
    `audit_personal_credentials` BOOLEAN NOT NULL DEFAULT true,
    `two_factor_mandatory` BOOLEAN NOT NULL DEFAULT false,
    `allow_api_access` BOOLEAN NOT NULL DEFAULT false,
    `expose_rate_limit_headers` BOOLEAN NOT NULL DEFAULT false,
    `api_limit_auth_token` INTEGER NOT NULL DEFAULT 10,
    `api_limit_credentials` INTEGER NOT NULL DEFAULT 50,
    `api_limit_credential_reveal` INTEGER NOT NULL DEFAULT 200,
    `api_limit_credential_file` INTEGER NOT NULL DEFAULT 30,
    `smtp_host` VARCHAR(191) NULL,
    `smtp_port` INTEGER NULL,
    `smtp_user` VARCHAR(191) NULL,
    `smtp_pass` TEXT NULL,
    `smtp_from_email` VARCHAR(191) NULL,
    `smtp_secure` BOOLEAN NOT NULL DEFAULT true,
    `updated_on` DATETIME(3) NOT NULL,
    `updated_by` VARCHAR(191) NULL,
    `last_login_archived_at` DATETIME(3) NULL,
    `last_archive_batch_id` VARCHAR(191) NULL,
    `rbac_version` INTEGER NOT NULL DEFAULT 1,
    `alert_tier1_days` INTEGER NOT NULL DEFAULT 60,
    `alert_tier2_days` INTEGER NOT NULL DEFAULT 30,
    `alert_tier3_days` INTEGER NOT NULL DEFAULT 15,
    `last_alert_evaluation_at` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sso_configuration` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `protocol` VARCHAR(191) NOT NULL DEFAULT 'OIDC',
    `display_name` VARCHAR(191) NOT NULL DEFAULT 'Single Sign-On',
    `oidc_issuer` TEXT NULL,
    `oidc_client_id` TEXT NULL,
    `oidc_client_secret` TEXT NULL,
    `saml_entry_point` TEXT NULL,
    `saml_idp_issuer` TEXT NULL,
    `saml_idp_cert` TEXT NULL,
    `updated_on` DATETIME(3) NOT NULL,
    `updated_by` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used` BOOLEAN NOT NULL DEFAULT false,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_token_key`(`token`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `two_factor_reset_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used` BOOLEAN NOT NULL DEFAULT false,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `two_factor_reset_tokens_token_key`(`token`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_login_logs` (
    `log_id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `outcome` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `reason_code` VARCHAR(191) NOT NULL,
    `reason_message` TEXT NULL,
    `auth_method` VARCHAR(191) NOT NULL,
    `ip_address` VARCHAR(191) NOT NULL,
    `user_agent` TEXT NULL,
    `device_fingerprint` VARCHAR(191) NULL,
    `geo_country` VARCHAR(191) NULL,
    `risk_level` VARCHAR(191) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `security_login_logs_email_idx`(`email`),
    INDEX `security_login_logs_ip_address_idx`(`ip_address`),
    INDEX `security_login_logs_outcome_idx`(`outcome`),
    PRIMARY KEY (`log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_login_logs_archive` (
    `archive_id` VARCHAR(191) NOT NULL,
    `original_log_id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `outcome` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `reason_code` VARCHAR(191) NOT NULL,
    `reason_message` TEXT NULL,
    `auth_method` VARCHAR(191) NOT NULL,
    `ip_address` VARCHAR(191) NOT NULL,
    `user_agent` TEXT NULL,
    `device_fingerprint` VARCHAR(191) NULL,
    `geo_country` VARCHAR(191) NULL,
    `risk_level` VARCHAR(191) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL,
    `archive_batch_id` VARCHAR(191) NOT NULL,
    `archived_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `archived_by` VARCHAR(191) NOT NULL DEFAULT 'SYSTEM',

    INDEX `security_login_logs_archive_archive_batch_id_idx`(`archive_batch_id`),
    INDEX `security_login_logs_archive_email_idx`(`email`),
    PRIMARY KEY (`archive_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `one_time_secrets` (
    `secret_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `secret_data` LONGTEXT NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `max_views` INTEGER NOT NULL DEFAULT 1,
    `current_views` INTEGER NOT NULL DEFAULT 0,
    `expires_at` DATETIME(3) NOT NULL,
    `shared_via` VARCHAR(191) NOT NULL DEFAULT 'LINK',
    `recipient_email` VARCHAR(191) NULL,
    `recipient_name` VARCHAR(191) NULL,
    `reference_id` VARCHAR(100) NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `api_client_id` VARCHAR(191) NULL,

    UNIQUE INDEX `one_time_secrets_token_key`(`token`),
    INDEX `one_time_secrets_created_by_idx`(`created_by`),
    UNIQUE INDEX `one_time_secrets_api_client_id_reference_id_key`(`api_client_id`, `reference_id`),
    PRIMARY KEY (`secret_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `license_registry` (
    `id` VARCHAR(191) NOT NULL,
    `reg_key` VARCHAR(100) NOT NULL,
    `reg_value` LONGBLOB NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `license_alert_log` (
    `id` VARCHAR(191) NOT NULL,
    `milestone_type` VARCHAR(50) NOT NULL,
    `license_version` VARCHAR(100) NOT NULL,
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `license_alert_log_milestone_type_license_version_key`(`milestone_type`, `license_version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expiry_alert_logs` (
    `log_id` VARCHAR(191) NOT NULL,
    `tier` INTEGER NOT NULL,
    `days_remaining` INTEGER NOT NULL,
    `recipient_email` VARCHAR(191) NOT NULL,
    `recipient_role` VARCHAR(191) NOT NULL,
    `credential_count` INTEGER NOT NULL DEFAULT 1,
    `credential_ids` TEXT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SENT',
    `error_message` TEXT NULL,
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `expiry_alert_logs_sent_at_idx`(`sent_at`),
    INDEX `expiry_alert_logs_recipient_email_idx`(`recipient_email`),
    PRIMARY KEY (`log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `api_clients` (
    `api_client_id` VARCHAR(191) NOT NULL,
    `client_name` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `client_secret_hash` TEXT NOT NULL,
    `cert_thumbprint` VARCHAR(191) NULL,
    `security_mode` VARCHAR(191) NOT NULL DEFAULT 'BASIC',
    `allow_file_download` BOOLEAN NOT NULL DEFAULT false,
    `scopes` TEXT NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `token_validity_seconds` INTEGER NOT NULL DEFAULT 300,
    `secret_expires_at` DATETIME(3) NULL,
    `last_used_at` DATETIME(3) NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_on` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_on` DATETIME(3) NOT NULL,

    UNIQUE INDEX `api_clients_client_id_key`(`client_id`),
    PRIMARY KEY (`api_client_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `api_activity_log` (
    `log_id` VARCHAR(191) NOT NULL,
    `api_client_id` VARCHAR(191) NULL,
    `client_name` VARCHAR(191) NULL,
    `endpoint` VARCHAR(191) NOT NULL,
    `method` VARCHAR(191) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `request_id` VARCHAR(191) NULL,
    `auth_type` VARCHAR(191) NULL,
    `certificate_identity` VARCHAR(191) NULL,
    `validation_status` VARCHAR(191) NULL,
    `response_status` VARCHAR(191) NOT NULL,
    `http_code` INTEGER NOT NULL,
    `error_message` TEXT NULL,
    `credential_id` VARCHAR(191) NULL,
    `application` VARCHAR(191) NULL,
    `environment` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `requested_scope` VARCHAR(191) NULL,
    `assigned_scope` TEXT NULL,
    `ip_address` VARCHAR(191) NULL,
    `user_agent` TEXT NULL,

    INDEX `api_activity_log_api_client_id_idx`(`api_client_id`),
    INDEX `api_activity_log_endpoint_idx`(`endpoint`),
    PRIMARY KEY (`log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `release_notes` (
    `note_id` VARCHAR(191) NOT NULL,
    `version` VARCHAR(20) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `tag` VARCHAR(20) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `release_notes_is_active_created_at_idx`(`is_active`, `created_at`),
    PRIMARY KEY (`note_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_notification_read` (
    `user_id` VARCHAR(191) NOT NULL,
    `last_read_note_id` VARCHAR(191) NULL,
    `read_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `synchronization_targets` (
    `sync_target_id` VARCHAR(191) NOT NULL,
    `target_name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `target_type` VARCHAR(191) NOT NULL,
    `status` ENUM('ENABLED', 'DISABLED') NOT NULL DEFAULT 'ENABLED',
    `host_url` VARCHAR(191) NOT NULL,
    `token_url` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `client_secret` TEXT NOT NULL,
    `certificate` LONGTEXT NULL,
    `tenant_label` VARCHAR(191) NOT NULL,
    `categories` JSON NOT NULL,
    `types` JSON NOT NULL,
    `environments` JSON NULL,
    `connection_health` ENUM('NEVER_TESTED', 'HEALTHY', 'FAILED') NOT NULL DEFAULT 'NEVER_TESTED',
    `last_test_timestamp` DATETIME(3) NULL,
    `last_test_response_time` INTEGER NULL,
    `last_test_http_status` INTEGER NULL,
    `last_test_error` TEXT NULL,
    `tested_by_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `synchronization_targets_target_name_key`(`target_name`),
    PRIMARY KEY (`sync_target_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sync_history` (
    `sync_history_id` VARCHAR(191) NOT NULL,
    `session_id` VARCHAR(191) NOT NULL,
    `target_id` VARCHAR(191) NULL,
    `target_name` VARCHAR(191) NOT NULL,
    `target_type` VARCHAR(191) NOT NULL,
    `platform` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `host_url` VARCHAR(191) NOT NULL,
    `credential_id` VARCHAR(191) NULL,
    `credential_name` VARCHAR(191) NOT NULL,
    `credential_type` VARCHAR(191) NOT NULL,
    `version` INTEGER NOT NULL,
    `category` VARCHAR(191) NULL,
    `environment` VARCHAR(191) NULL,
    `operation` VARCHAR(191) NOT NULL,
    `execution_type` VARCHAR(191) NOT NULL,
    `started_at` DATETIME(3) NOT NULL,
    `completed_at` DATETIME(3) NOT NULL,
    `duration_ms` INTEGER NOT NULL,
    `initiated_by_id` VARCHAR(191) NULL,
    `initiated_by_name` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `parent_history_id` VARCHAR(191) NULL,
    `endpoint` VARCHAR(191) NOT NULL,
    `http_method` VARCHAR(191) NOT NULL,
    `request_headers` TEXT NULL,
    `request_body` TEXT NULL,
    `http_status` INTEGER NULL,
    `response_headers` TEXT NULL,
    `response_body` TEXT NULL,
    `provider_correlation_id` VARCHAR(191) NULL,
    `error_message` TEXT NULL,

    INDEX `sync_history_target_id_idx`(`target_id`),
    INDEX `sync_history_initiated_by_id_idx`(`initiated_by_id`),
    INDEX `sync_history_session_id_idx`(`session_id`),
    PRIMARY KEY (`sync_history_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_invites` ADD CONSTRAINT `user_invites_invited_by_fkey` FOREIGN KEY (`invited_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iam_user_group_mapping` ADD CONSTRAINT `iam_user_group_mapping_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iam_user_group_mapping` ADD CONSTRAINT `iam_user_group_mapping_group_id_fkey` FOREIGN KEY (`group_id`) REFERENCES `iam_user_groups`(`group_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iam_user_group_access` ADD CONSTRAINT `iam_user_group_access_user_group_id_fkey` FOREIGN KEY (`user_group_id`) REFERENCES `iam_user_groups`(`group_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iam_user_group_access` ADD CONSTRAINT `iam_user_group_access_access_group_id_fkey` FOREIGN KEY (`access_group_id`) REFERENCES `iam_access_groups`(`access_group_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `iam_access_group_policy` ADD CONSTRAINT `iam_access_group_policy_access_group_id_fkey` FOREIGN KEY (`access_group_id`) REFERENCES `iam_access_groups`(`access_group_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `credential_master` ADD CONSTRAINT `credential_master_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `credential_master` ADD CONSTRAINT `credential_master_last_modified_by_fkey` FOREIGN KEY (`last_modified_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_password` ADD CONSTRAINT `cred_password_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_api_oauth` ADD CONSTRAINT `cred_api_oauth_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_key_cert` ADD CONSTRAINT `cred_key_cert_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_token` ADD CONSTRAINT `cred_token_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_file` ADD CONSTRAINT `cred_file_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cred_secure_note` ADD CONSTRAINT `cred_secure_note_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_performed_by_fkey` FOREIGN KEY (`performed_by`) REFERENCES `users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_api_client_id_fkey` FOREIGN KEY (`api_client_id`) REFERENCES `api_clients`(`api_client_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expiry_notification` ADD CONSTRAINT `expiry_notification_credential_id_fkey` FOREIGN KEY (`credential_id`) REFERENCES `credential_master`(`credential_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `one_time_secrets` ADD CONSTRAINT `one_time_secrets_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `one_time_secrets` ADD CONSTRAINT `one_time_secrets_api_client_id_fkey` FOREIGN KEY (`api_client_id`) REFERENCES `api_clients`(`api_client_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `api_clients` ADD CONSTRAINT `api_clients_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `synchronization_targets` ADD CONSTRAINT `synchronization_targets_tested_by_id_fkey` FOREIGN KEY (`tested_by_id`) REFERENCES `users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sync_history` ADD CONSTRAINT `sync_history_target_id_fkey` FOREIGN KEY (`target_id`) REFERENCES `synchronization_targets`(`sync_target_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sync_history` ADD CONSTRAINT `sync_history_initiated_by_id_fkey` FOREIGN KEY (`initiated_by_id`) REFERENCES `users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

