use std::sync::Arc;

use crate::application::use_cases::auth::{
    DeleteUserUseCase, GetUserUseCase, ListUsersUseCase, LoginUseCase, RefreshTokenUseCase,
    UpdateUserUseCase,
};
use crate::application::use_cases::create_user::CreateUserUseCase;
use crate::domain::repositories::TokenService;
use crate::infrastructure::config::AppConfig;
use crate::infrastructure::logging::Logger;

#[derive(Clone)]
pub struct AppState {
    pub config: AppConfig,
    pub logger: Arc<Logger>,
    pub login_use_case: Arc<LoginUseCase>,
    pub refresh_token_use_case: Arc<RefreshTokenUseCase>,
    pub create_user_use_case: Arc<CreateUserUseCase>,
    pub get_user_use_case: Arc<GetUserUseCase>,
    pub list_users_use_case: Arc<ListUsersUseCase>,
    pub update_user_use_case: Arc<UpdateUserUseCase>,
    pub delete_user_use_case: Arc<DeleteUserUseCase>,
    pub token_service: Arc<dyn TokenService>,
}
