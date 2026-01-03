        // Supabase configuration
        const SUPABASE_URL = 'https://iufyolrbspeqntooodck.supabase.co';
        const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1ZnlvbHJic3BlcW50b29vZGNrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2MDQ0MjIsImV4cCI6MjA4MDE4MDQyMn0.5FnEhvEUil2P4Ugl820v1JuPmETngFbfgOWPjI7BZPc';
        const { createClient } = window.supabase;
        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        const authContainer = document.getElementById('auth-container');
        const appContainer = document.getElementById('app-container');
        
        let currentCalculatedBill = null; 
        let currentUser = null;

        window.onload = () => {
            checkAuthState();
        };

        async function checkAuthState() {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (session?.user) {
                const userData = await fetchUserData(session.user.id);
                if (userData) {
                    currentUser = userData;
                    showApp(userData);
                }
            }
        }

        function toggleAuth(type) {
            const loginForm = document.getElementById('login-form');
            const signupForm = document.getElementById('signup-form');
            
            if (type === 'signup') {
                loginForm.style.display = 'none';
                signupForm.style.display = 'block';
                signupForm.classList.add('fade-in');
            } else {
                signupForm.style.display = 'none';
                loginForm.style.display = 'block';
                loginForm.classList.add('fade-in');
            }
        }

     
        document.getElementById('form-signup').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value;
            const email = document.getElementById('signup-email').value;
            const pass = document.getElementById('signup-pass').value;

            try {
                // Sign up with Supabase Auth
                const { data, error: signUpError } = await supabase.auth.signUp({
                    email,
                    password: pass,
                    options: {
                        data: {
                            name: name
                        }
                    }
                });

                console.log('Supabase signUp response:', data, signUpError);

                if (signUpError) throw signUpError;

                // Inform the user. Some Supabase projects require email confirmation.
                const message = data?.user
                    ? 'Account created! Please check your email to confirm (if required), then log in.'
                    : 'Sign-up initiated. Please check your email to finish sign-up.';

                // Wait a moment for server-side profile creation triggers (if any)
                setTimeout(() => {
                    alert(message);
                    toggleAuth('login');
                    const form = document.getElementById('form-signup');
                    if (form && typeof form.reset === 'function') form.reset();
                }, 500);
            } catch (error) {
                alert('Error: ' + (error?.message || error));
                console.error('Signup error:', error);
            }
        });

      
        document.getElementById('form-login').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const pass = document.getElementById('login-pass').value;

            try {
                const { data: { user }, error } = await supabase.auth.signInWithPassword({
                    email,
                    password: pass
                });

                if (error) throw error;

                const userData = await fetchUserData(user.id);
                if (userData) {
                    currentUser = userData;
                    showApp(userData);
                } else {
                    throw new Error('User profile not found');
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });

        async function logout() {
            const { error } = await supabase.auth.signOut();
            if (error) {
                console.error('Logout error:', error);
            }
            currentUser = null;
            appContainer.style.display = 'none';
            authContainer.style.display = 'flex';
            const loginForm = document.getElementById('form-login');
            if (loginForm && typeof loginForm.reset === 'function') loginForm.reset();
        }

   

        async function fetchUserData(userId) {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', userId)
                .single();
            
            if (error) {
                console.error('Error fetching user:', error);
                return null;
            }
            return data;
        }

        function getCurrentUser() {
            return currentUser;
        }

        function showApp(user) {
            authContainer.style.display = 'none';
            appContainer.style.display = 'flex';
            
            updateProfileUI(user);
            loadDashboard(user);
            renderTable(user);
        }

        async function updateUserInDB(updatedUser) {
            const { data, error } = await supabase
                .from('users')
                .update({
                    name: updatedUser.name,
                    email: updatedUser.email,
                    address: updatedUser.address,
                    phone: updatedUser.phone,
                    avatar: updatedUser.avatar
                })
                .eq('id', updatedUser.id)
                .select()
                .single();

            if (error) {
                console.error('Error updating user:', error);
                return false;
            }
            currentUser = data;
            return true;
        }



        let isEditing = false;

        function updateProfileUI(user) {
            document.getElementById('header-avatar').src = user.avatar || 'https://i.pravatar.cc/150?img=12';
            
            document.getElementById('profile-name-input').value = user.name;
            document.getElementById('profile-email-input').value = user.email;
            document.getElementById('profile-address-input').value = user.address || '';
            document.getElementById('profile-phone-input').value = user.phone || '';
            document.getElementById('profile-avatar-img').src = user.avatar || 'https://i.pravatar.cc/150?img=12';
        }

        function toggleEditProfile() {
            const inputs = document.querySelectorAll('.profile-input');
            const wrapper = document.getElementById('profile-avatar-wrapper');
            const editBtn = document.getElementById('btn-edit-toggle');
            const saveBtn = document.getElementById('btn-save-changes');

            isEditing = !isEditing;

            if (isEditing) {
                inputs.forEach(input => {
                    if (input.type !== 'password') input.disabled = false;
                });
                wrapper.classList.add('editing');
                editBtn.style.display = 'none';
                saveBtn.style.display = 'block';
                document.getElementById('profile-name-input').focus();
            } else {
                inputs.forEach(input => input.disabled = true);
                wrapper.classList.remove('editing');
                editBtn.style.display = 'block';
                saveBtn.style.display = 'none';
            }
        }

        function triggerImageUpload() {
            if (isEditing) {
                document.getElementById('file-upload').click();
            }
        }

        async function handleImageUpload(input) {
            if (input.files && input.files[0]) {
                const file = input.files[0];
                const user = getCurrentUser();
                
                try {
                    // Upload to Supabase Storage
                    const fileExt = file.name.split('.').pop();
                    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
                    const filePath = `avatars/${fileName}`;

                    const { error: uploadError } = await supabase.storage
                        .from('avatars')
                        .upload(filePath, file, { upsert: true });

                    if (uploadError) throw uploadError;

                    // Get public URL
                    const { data } = supabase.storage
                        .from('avatars')
                        .getPublicUrl(filePath);

                    const publicURL = data.publicUrl;
                    document.getElementById('profile-avatar-img').src = publicURL;
                    
                    alert('Image uploaded successfully!');
                } catch (error) {
                    alert('Error uploading image: ' + error.message);
                    console.error('Upload error:', error);
                }
            }
        }

        function saveProfileChanges() {
            const user = getCurrentUser();
            
            user.name = document.getElementById('profile-name-input').value;
            user.email = document.getElementById('profile-email-input').value;
            user.address = document.getElementById('profile-address-input').value;
            user.phone = document.getElementById('profile-phone-input').value;
            user.avatar = document.getElementById('profile-avatar-img').src;

            updateUserInDB(user).then(success => {
                if (success) {
                    document.getElementById('header-avatar').src = user.avatar;
                    toggleEditProfile();
                    alert('Profile updated successfully!');
                } else {
                    alert('Failed to update profile');
                }
            });
        }


        function navigate(page, evt) {
            document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
            const navElement = evt ? evt.currentTarget : document.querySelector(`.nav-item[onclick*="'${page}'"]`);
            if (navElement) navElement.classList.add('active');

            document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
            const view = document.getElementById(`view-${page}`);
            if (view) view.classList.add('active');

            const titles = {
                'dashboard': 'Main Dashboard',
                'generate': 'Generate Bill',
                'result': 'Bill Results',
                'profile': 'Profile'
            };
            document.getElementById('breadcrumb').innerText = `Pages / ${page.charAt(0).toUpperCase() + page.slice(1)}`;
            document.getElementById('page-title').innerText = titles[page] || '';
        }
        document.getElementById('calc-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const kwh = parseFloat(document.getElementById('input-kwh').value);
            const rate = parseFloat(document.getElementById('input-rate').value);
            const total = kwh * rate;

            document.getElementById('display-amount').innerText = `₱ ${total.toFixed(2)}`;
            document.getElementById('bill-result').style.display = 'block';
            document.getElementById('bill-result').classList.add('fade-in');

            currentCalculatedBill = {
                date: new Date().toLocaleDateString(),
                kwh: kwh,
                rate: rate,
                total: total,
                status: 'Unpaid'
            };
        });

        async function saveBill() {
            if (!currentCalculatedBill) return;

            const user = getCurrentUser();
            
            try {
                const { data, error } = await supabase
                    .from('bills')
                    .insert([{
                        user_id: user.id,
                        date: currentCalculatedBill.date,
                        kwh: currentCalculatedBill.kwh,
                        rate: currentCalculatedBill.rate,
                        total: currentCalculatedBill.total,
                        status: currentCalculatedBill.status
                    }])
                    .select();

                if (error) throw error;

                alert('Bill saved successfully!');
                document.getElementById('bill-result').style.display = 'none';
                document.getElementById('calc-form').reset();

                // Refresh dashboard and table
                const updatedUser = await fetchUserData(user.id);
                if (updatedUser) {
                    currentUser = updatedUser;
                    await loadDashboard(updatedUser);
                    await renderTable(updatedUser);
                }
            } catch (error) {
                alert('Error saving bill: ' + error.message);
            }
        }

        async function generateReceiptHTML(billData, user) {
            // Get the total count of bills for this user
            const { data: allBills } = await supabase
                .from('bills')
                .select('id')
                .eq('user_id', user.id)
                .order('created_at', { ascending: true });
            
            const billNumber = allBills ? allBills.length : 1;
            
            return `
                <div style="text-align: center; border-bottom: 2px dashed #ccc; padding-bottom: 15px; margin-bottom: 15px;">
                    <h2 style="color: var(--dark-blue); margin-bottom: 5px;">ELECTRIC BILLING RECEIPT</h2>
                    <p style="font-size: 0.8rem; color: #666;">** NOT OFFICIAL RECEIPT **</p>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <p style="font-weight: bold; margin-bottom: 10px; color: #333;">Billing Information:</p>
                    <table style="width: 100%; font-size: 0.9rem; border-collapse: collapse;">
                        <tr><td style="padding: 5px 0; border: none;">Name:</td><td style="text-align: right; font-weight: 600; padding: 5px 0; border: none;">${user.name}</td></tr>
                        <tr><td style="padding: 5px 0; border: none;">Address:</td><td style="text-align: right; padding: 5px 0; border: none;">${user.address || 'N/A'}</td></tr>
                        <tr><td style="padding: 5px 0; border: none;">Bill #:</td><td style="text-align: right; font-weight: 600; padding: 5px 0; border: none;">${billNumber}</td></tr>
                        <tr><td style="padding: 5px 0; border: none;">Date:</td><td style="text-align: right; padding: 5px 0; border: none;">${billData.date}</td></tr>
                    </table>
                </div>

                <div style="border-top: 2px solid #333; border-bottom: 2px solid #333; padding: 15px 0; margin-bottom: 20px;">
                    <p style="font-weight: bold; margin-bottom: 10px; color: #333;">Consumption Details:</p>
                    <table style="width: 100%; font-size: 0.9rem; border-collapse: collapse;">
                        <tr><td style="padding: 5px 0; border: none;">Consumption:</td><td style="text-align: right; padding: 5px 0; border: none;">${billData.kwh.toFixed(2)} kWh</td></tr>
                        <tr><td style="padding: 5px 0; border: none;">Rate per kWh:</td><td style="text-align: right; padding: 5px 0; border: none;">₱ ${billData.rate.toFixed(2)}</td></tr>
                        <tr><td style="padding: 5px 0; border: none;">Status:</td><td style="text-align: right; padding: 5px 0; border: none; color: ${billData.status === 'Paid' ? 'green' : 'red'}; font-weight: 600;">${billData.status}</td></tr>
                    </table>
                </div>

                <div style="text-align: right; font-size: 1.5rem; color: var(--primary-blue); font-weight: 700;">
                    TOTAL DUE: ₱ ${billData.total.toFixed(2)}
                </div>

                <div style="margin-top: 30px; text-align: center; font-size: 0.75rem; color: #999;">
                    <p>Thank you for using the Electric Bill Calculator.</p>
                    <p>Generated on ${new Date().toLocaleString()}.</p>
                </div>
            `;
        }

        async function showReceipt(billData) {
            const user = getCurrentUser();
            const receiptModal = document.getElementById('receipt-modal');
            const receiptContent = document.getElementById('receipt-content');
            
            const html = await generateReceiptHTML(billData, user);
            receiptContent.innerHTML = html;
            
            // Add Print and Download buttons
            const buttonContainer = document.createElement('div');
            buttonContainer.style.cssText = 'display: flex; gap: 15px; justify-content: center; margin-top: 20px; padding: 20px; background: #f5f5f5; border-radius: 8px;';
            
            const printBtn = document.createElement('button');
            printBtn.innerHTML = '<i class="fas fa-print"></i> Print';
            printBtn.className = 'btn-auth btn-black';
            printBtn.style.cssText = 'width: auto; padding: 10px 20px; display: flex; align-items: center; gap: 8px;';
            printBtn.onclick = () => {
                window.print();
            };
            
            const downloadBtn = document.createElement('button');
            downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download PDF';
            downloadBtn.className = 'btn-auth';
            downloadBtn.style.cssText = 'width: auto; padding: 10px 20px; display: flex; align-items: center; gap: 8px; background-color: var(--success); color: white;';
            downloadBtn.onclick = () => {
                downloadPDF(billData, user);
            };
            
            buttonContainer.appendChild(printBtn);
            buttonContainer.appendChild(downloadBtn);
            receiptContent.appendChild(buttonContainer);
            
            receiptModal.style.display = 'flex';
        }

        async function downloadPDF(billData, user) {
            // Create a simple PDF download using HTML to image/PDF
            const element = document.getElementById('receipt-content');
            const opt = {
                margin: 10,
                filename: `bill-${billData.date.replace(/\//g, '-')}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
            };
            
            // If html2pdf library is available, use it. Otherwise use browser print
            if (typeof html2pdf !== 'undefined') {
                html2pdf().set(opt).from(element).save();
            } else {
                // Fallback: use window.print() which opens print dialog with save as PDF option
                alert('Tip: Use your browser\'s print dialog (Ctrl+P) and select "Save as PDF" to download.');
                window.print();
            }
        }

        function closeReceiptModal() {
            document.getElementById('receipt-modal').style.display = 'none';
        }

        function downloadCurrentReceipt() {
            if (currentCalculatedBill) {
                showReceipt(currentCalculatedBill);
            } else {
                alert('Please calculate a bill first.');
            }
        }

        function downloadBillFromHistory(billId) {
            supabase
                .from('bills')
                .select('*')
                .eq('id', billId)
                .single()
                .then(({ data: billData, error }) => {
                    if (error) {
                        alert('Error loading bill: ' + error.message);
                        return;
                    }
                    if (billData) {
                        showReceipt(billData);
                    }
                });
        }


        async function renderTable(user) {
            const tbody = document.getElementById('results-body');
            tbody.innerHTML = '';
            
            try {
                const { data: bills, error } = await supabase
                    .from('bills')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (error) throw error;

                if (bills && bills.length > 0) {
                    bills.forEach((bill, index) => {
                        const tr = document.createElement('tr');
                        tr.innerHTML = `
                            <td>${bill.date}</td>
                            <td>${bill.kwh} kWh</td>
                            <td>₱${bill.rate}</td>
                            <td style="font-weight:bold;">₱${bill.total.toFixed(2)}</td>
                            <td><span style="background:${bill.status === 'Paid' ? '#D1FAE5' : '#FEE2E2'}; color:${bill.status === 'Paid' ? '#065F46' : '#991B1B'}; padding: 5px 10px; border-radius: 15px; font-size: 0.8rem;">${bill.status}</span></td>
                            <td>
                                <i class="fas fa-download download-btn" onclick="downloadBillFromHistory(${bill.id})" title="Download Receipt"></i>
                            </td>
                        `;
                        tbody.appendChild(tr);
                    });
                } else {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#999;">No bills generated yet.</td></tr>';
                }
            } catch (error) {
                console.error('Error rendering table:', error);
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#999;">Error loading bills.</td></tr>';
            }
        }

        let myChart = null;
        async function loadDashboard(user) {
            try {
                const { data: bills, error } = await supabase
                    .from('bills')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (error) throw error;

                const totalKwh = bills.reduce((acc, curr) => acc + curr.kwh, 0);
                const totalAmount = bills.reduce((acc, curr) => acc + curr.total, 0);

                document.getElementById('dash-consumption').innerText = `${totalKwh.toFixed(2)} kWh`;
                document.getElementById('dash-paid').innerText = `₱ ${totalAmount.toFixed(2)}`;
                document.getElementById('dash-bills').innerText = bills.length;

                const ctx = document.getElementById('consumptionChart').getContext('2d');
                const recentBills = bills.slice(0, 5);
                const labels = recentBills.map(b => b.date);
                const data = recentBills.map(b => b.total);

                if (myChart) myChart.destroy();

                myChart = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels.length ? labels : ['No Data'],
                        datasets: [{
                            label: 'Bill Amount (₱)',
                            data: data.length ? data : [0],
                            backgroundColor: '#3B82F6',
                            borderRadius: 5
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false }
                        },
                        scales: {
                            y: { beginAtZero: true }
                        }
                    }
                });
            } catch (error) {
                console.error('Error loading dashboard:', error);
            }
        }