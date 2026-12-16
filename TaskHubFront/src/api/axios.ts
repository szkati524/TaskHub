import axios,{AxiosError,type InternalAxiosRequestConfig} from "axios";

export const TOKEN_STORAGE_KEY = 'taskhub_jwt_token';

export const apiClient = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});
apiClient.interceptors.request.use(
(config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if(token) {
        config.headers.Authorization = 'Bearer ${token}';
    }
    return config;
},
(error: AxiosError) => {
    return Promise.reject(error);
}
);
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    (error:AxiosError) => {
        if(error.response?.status === 401){
            localStorage.removeItem(TOKEN_STORAGE_KEY);

            if(window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
return Promise.reject(error);
    }
)