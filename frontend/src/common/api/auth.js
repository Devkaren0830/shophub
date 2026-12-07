import instance from "./axios";

export const register = async (__object) => {
  try {
    const response = await instance.post("/register", __object);
    return response;
  } catch (error) {
    console.error("Error registering user:", error);
    throw error;
  }
};

export const verifyCode = async (email, code) => {
  try {
    const response = await instance.post("/verify-email", { email, code });
    return response;
  } catch (error) {
    console.error("Error verifying code:", error);
    throw error;
  }
};
export const login = async (email, password) => {
  try {
    const response = await instance.post("/login", { email, password });
    return response;
  } catch (error) {
    console.error("Error logging in:", error);
    throw error;
  }
};

export const validateToken = async (token) => {
  try {
    const response = await instance.post("/validation-token", { token });
    return response;
  } catch (error) {
    console.error("Error validating token:", error);
    throw error;
  }
};

export const addProduct = async (product) => {
  try {
    const response = await instance.post("/addProduct", product);
    return response;
  } catch (error) {
    console.error("Error adding product:", error);
    throw error;
  }
};

export const getProducts = async () => {
  try {
    const response = await instance.get("/getProducts");
    return response;
  } catch (error) {
    console.error("Error getting products:", error);
    throw error;
  }
};

export const deleteProduct = async (id) => {
  try {
    const response = await instance.delete(`/deleteProduct/${id}`);
    return response;
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

export const updateProduct = async (id, product) => {
  try {
    const response = await instance.put(`/updateProduct/${id}`, product);
    return response;
  } catch (error) {
    console.error("Error updating product:", error);
    throw error;
  }
};

export const getProductById = async (id) => {
  try {
    const response = await instance.get(`/get-product/${id}`);
    return response;
  } catch (error) {
    console.error("Error getting product:", error);
    throw error;
  }
};
