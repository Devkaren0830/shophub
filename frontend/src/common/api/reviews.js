import instance from "./axios";

export const getReviews = async (productId) => {
  const response = await instance.get(`/products/${productId}/reviews`);
  return response.data;
};

export const saveReview = async (productId, rating, comment) => {
  const response = await instance.post(`/products/${productId}/reviews`, {
    rating,
    comment,
  });
  return response.data;
};

export const canReview = async (productId) => {
  const response = await instance.get(`/products/${productId}/can-review`);
  return response.data.canReview;
};

export const getMyReviews = async () => {
  const response = await instance.get("/my-reviews");
  return response.data;
};
