import React, { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { FaHeart, FaRegHeart, FaRegComment, FaShareSquare } from 'react-icons/fa';

const CommunityPage = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const [posts, setPosts] = useState([]);
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const response = await api.get('/posts');
        setPosts(response.data);
      } catch (error) {
        console.error("Failed to fetch posts:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postText.trim() && !postImage) return;

    setIsSubmitting(true);
    let imageUrl = '';

    if (postImage) {
      const formData = new FormData();
      formData.append('image', postImage);
      try {
        const response = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        imageUrl = response.data.imagePath;
      } catch (error) {
        console.error("Image upload failed:", error);
        alert("Image upload failed. Please try a different image.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const postData = { text: postText, image: imageUrl };
      const response = await api.post('/posts', postData);
      setPosts([response.data, ...posts]);
      setPostText('');
      setPostImage(null);
      document.getElementById('image-upload-input').value = null;
    } catch (error) {
      console.error("Failed to create post:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      const response = await api.put(`/posts/${postId}/like`);
      setPosts(posts.map(post =>
        post._id === postId ? { ...post, likes: response.data } : post
      ));
    } catch (error) {
      console.error("Failed to like post:", error);
    }
  };

  if (loading || authLoading) {
    return <div className="text-center mt-8">Loading community feed...</div>;
  }

  // Check if user is logged in
  if (!user) {
    return (
      <div className="text-center mt-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-red-800 mb-2">Authentication Required</h2>
          <p className="text-red-600">Please log in to access the community feed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Create Post Form */}
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <form onSubmit={handleCreatePost}>
          <textarea
            className="w-full p-2 border rounded-lg"
            rows="3"
            placeholder={`What's on your mind, ${user.name}?`}
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
          ></textarea>

          <div className="mt-2">
            <label htmlFor="image-upload-input" className="cursor-pointer text-sm text-blue-600 hover:underline">
              {postImage ? `Selected: ${postImage.name}` : 'Add a photo'}
            </label>
            <input
              id="image-upload-input"
              type="file"
              className="hidden"
              onChange={(e) => setPostImage(e.target.files[0])}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:bg-green-400"
          >
            {isSubmitting ? 'Posting...' : 'Post'}
          </button>
        </form>
      </div>

      {/* Posts Feed */}
      <div className="space-y-6">
        {posts.map(post => {
          const isLikedByUser = user && post.likes.includes(user._id);
          return (
            <div key={post._id} className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center mb-2">
                <div>
                  <p className="font-bold text-gray-800">{post.user?.name || 'Anonymous'}</p>
                  <p className="text-gray-500 text-sm">
                    {new Date(post.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <p className="text-gray-700 my-2">{post.text}</p>
              {post.image && (
                <img
                  src={`http://localhost:5001${post.image}`}
                  alt="Community post"
                  className="mt-2 rounded-lg w-full"
                />
              )}

              {/* Social Action Bar */}
              <div className="mt-4 pt-2 border-t flex items-center justify-around">
                <button
                  onClick={() => handleLike(post._id)}
                  className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition-transform transform hover:scale-110"
                >
                  {isLikedByUser ? (
                    <FaHeart className="text-red-500" size="1.5em" />
                  ) : (
                    <FaRegHeart size="1.5em" />
                  )}
                  <span className="text-sm font-semibold">{post.likes.length}</span>
                </button>

                <button
                  className="flex items-center gap-12 text-gray-600 hover:text-blue-500 transition-transform transform hover:scale-110"
                >
                  <FaRegComment size="1.5em" />
                  <span className="text-sm font-semibold">Comment</span>
                </button>

                <button
                  className="flex items-center gap-2 text-gray-600 hover:text-green-500 transition-transform transform hover:scale-110"
                >
                  <FaShareSquare size="1.5em" />
                  <span className="text-sm font-semibold">Share</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CommunityPage;
