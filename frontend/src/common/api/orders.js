import instance from "./axios";

export const createOrder = async (items, shipping_address) => {
  try {
    const response = await instance.post("/createOrder", {
      items,
      shipping_address,
    });
    return response.data;
  } catch (error) {
    console.error("Error creating order:", error);
    throw error;
  }
};

export const getMyOrders = async () => {
  try {
    const response = await instance.get("/getMyOrders");
    return response.data;
  } catch (error) {
    console.error("Error getting orders:", error);
    throw error;
  }
};

export const getOrderById = async (id) => {
  try {
    const response = await instance.get(`/get-order/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error getting order:", error);
    throw error;
  }
};

export const updateOrderStatus = async (id, status) => {
  try {
    const response = await instance.put(`/updateOrderStatus/${id}`, { status });
    return response.data;
  } catch (error) {
    console.error("Error updating order status:", error);
    throw error;
  }
};

export const createCheckoutSession = async (orderId) => {
  try {
    const response = await instance.post("/payment/create-checkout-session", {
      orderId,
    });
    return response;
  } catch (error) {
    console.error("Error creating Stripe checkout session:", error);
    throw error;
  }
};

export const fetchSellerProfile = async (orderId) => {
  try {
    const response = await instance.get(`/sellers/${orderId}`);
    console.log(response);
    return response;
  } catch (error) {
    console.error("Error fetching order profile:", error);
  }
};

export const fetchSellerConversations = async (sellerId) => {
  try {
    const response = await instance.get(`/messages/conversations/${sellerId}`);
    return response;
  } catch (error) {
    console.error("Error fetching seller conversations:", error);
    return null;
  }
};

export const sendMessageToSeller = async (sellerId, message) => {
  try {
    const response = await instance.post(`/messages/send`, {
      receiverId: sellerId,
      message,
    });
    return response;
  } catch (error) {
    console.error("Error sending message:", error);
    return null;
  }
};
