const app = Vue.createApp({
    data() {
        return {
            storeName: 'After-School Activities',
            lessons: [],
            cart: [],
            currentView: 'lessons', // 'lessons' or 'checkout'
            searchQuery: '',
            sortBy: 'subject',
            sortOrder: 'asc',
            order: {
                name: '',
                phone: ''
            },
            // Change this to your Render.com URL when deployed later (e.g., https://M01006574-after-school.onrender.com)
            apiBaseUrl: 'http://localhost:3000'
        };
    },
    computed: {
        cartItemCount() {
            return this.cart.length;
        },
        filteredLessons() {
            if (!this.searchQuery) return this.lessons;
            const query = this.searchQuery.toLowerCase();
            return this.lessons.filter(lesson => 
                lesson.subject.toLowerCase().includes(query) ||
                lesson.location.toLowerCase().includes(query)
            );
        },
        sortedLessons() {
            let lessonsArray = [...this.filteredLessons];
            lessonsArray.sort((a, b) => {
                let modifier = this.sortOrder === 'asc' ? 1 : -1;
                let valA = a[this.sortBy];
                let valB = b[this.sortBy];

                if (typeof valA === 'string') {
                    return valA.localeCompare(valB) * modifier;
                }
                return (valA - valB) * modifier;
            });
            return lessonsArray;
        },
        isFormValid() {
            const nameRegex = /^[A-Za-z\s]+$/;
            const phoneRegex = /^\d+$/;
            return nameRegex.test(this.order.name) && 
                   phoneRegex.test(this.order.phone) && 
                   this.cart.length > 0;
        }
    },
    created() {
        this.fetchLessons();
    },
    methods: {
        // Fetch lessons from the backend using native fetch with promises
        fetchLessons() {
            fetch(`${this.apiBaseUrl}/lessons`)
                .then(response => response.json())
                .then(data => {
                    this.lessons = data;
                })
                .catch(error => {
                    console.error('Error fetching lessons:', error);
                });
        },
        // Toggle between lessons view and checkout view
        toggleCheckout() {
            this.currentView = this.currentView === 'lessons' ? 'checkout' : 'lessons';
        },
        // Add lesson to cart and reduce available spaces
        addToCart(lesson) {
            if (lesson.availableSpaces > 0) {
                lesson.availableSpaces--;
                this.cart.push({ ...lesson });
            }
        },
        // Remove item from cart and restore available spaces
        removeFromCart(index) {
            const removedItem = this.cart.splice(index, 1)[0];
            const originalLesson = this.lessons.find(l => l._id === removedItem._id);
            if (originalLesson) {
                originalLesson.availableSpaces++;
            }
        },
        // Send order to backend and update lesson spaces via PUT
        submitOrder() {
            const orderData = {
                name: this.order.name,
                phone: this.order.phone,
                lessons: this.cart.map(item => ({ id: item._id, subject: item.subject, price: item.price }))
            };

            // 1. Save order via POST
            fetch(`${this.apiBaseUrl}/order`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            })
            .then(response => response.json())
            .then(orderResult => {
                // 2. Update spaces on backend via PUT for purchased lessons
                const updatePromises = this.cart.map(item => {
                    return fetch(`${this.apiBaseUrl}/lessons/${item._id}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ availableSpaces: item.availableSpaces })
                    });
                });

                return Promise.all(updatePromises);
            })
            .then(() => {
                alert('Order submitted successfully!');
                this.cart = [];
                this.order.name = '';
                this.order.phone = '';
                this.currentView = 'lessons';
                this.fetchLessons();
            })
            .catch(error => {
                console.error('Error submitting order:', error);
                alert('Failed to submit order. Please try again.');
            });
        }
    }
});

app.mount('#app');