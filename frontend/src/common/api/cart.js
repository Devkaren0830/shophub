import instance from "./axios";

export const getCart = async () => {
  const response = await instance.get(`/cart`);
  return response;
};

export const addToCart = async (product_id, quantity, price) => {
  const response = await instance.post("/AddCart", {
    product_id,
    quantity,
    price,
  });
  return response;
};

export const removeFromCart = async (cartId) => {
  const response = await instance.delete(`/cart/${cartId}`);
  return response;
};

export const updateQuantity = async (cartId, quantity) => {
  const response = await instance.put(`/cart`, { cartId, quantity });
  return response;
};

export const clearCart = async () => {
  const response = await instance.delete(`/cart/clear`);
  return response;
};
