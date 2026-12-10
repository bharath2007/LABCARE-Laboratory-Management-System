
import { supabase, showMessage } from "./supabase.js";
import "./common.js";

const patientSelect = document.getElementById("patient_id");
const testSelect = document.getElementById("test_id");
const orderForm = document.getElementById("orderForm");
const ordersBody = document.getElementById("ordersBody");

let availableTests = [];

// Load registered patients
async function loadPatients() {
    const { data, error } = await supabase
        .from("patients")
        .select("id, name")
        .order("name");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    patientSelect.innerHTML =
        '<option value="">Choose Patient</option>';

    (data || []).forEach(patient => {
        const option = document.createElement("option");

        option.value = patient.id;
        option.textContent = patient.name;

        patientSelect.appendChild(option);
    });
}

// Load diagnostic tests
async function loadTests() {
    const { data, error } = await supabase
        .from("diagnostic_tests")
        .select("id, test_name, sample_type")
        .order("test_name");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    availableTests = data || [];

    testSelect.innerHTML =
        '<option value="">Choose Test</option>';

    availableTests.forEach(test => {
        const option = document.createElement("option");

        option.value = test.id;
        option.textContent = test.test_name;

        testSelect.appendChild(option);
    });
}

// Create test order
orderForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const patientId = patientSelect.value;
    const testId = testSelect.value;

    if (!patientId || !testId) {
        showMessage("Please select a patient and test.", "error");
        return;
    }

    const selectedTest = availableTests.find(
        test => test.id === testId
    );

    if (!selectedTest) {
        showMessage("Please select a valid test.", "error");
        return;
    }

    const order = {
        patient_id: patientId,
        test_id: testId,
        priority: document.getElementById("priority").value,
        notes: document.getElementById("order_notes").value
    };

    // Insert order
    const { data, error } = await supabase
        .from("test_orders")
        .insert(order)
        .select("id")
        .single();

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    // Automatically create sample
    const sample = {
        order_id: data.id,
        sample_type: selectedTest.sample_type,
        status: "Pending"
    };

    const { error: sampleError } = await supabase
        .from("samples")
        .insert(sample);

    if (sampleError) {
        showMessage(
            "Order created, but sample creation failed: " +
            sampleError.message,
            "error"
        );

        return;
    }

    showMessage("Order and sample created successfully!");

    orderForm.reset();

    await loadOrders();
});

// Display orders
async function loadOrders() {
    const { data, error } = await supabase
        .from("test_orders")
        .select(`
            id,
            priority,
            status,
            created_at,
            patients(name),
            diagnostic_tests(test_name)
        `)
        .order("created_at", { ascending: false });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    ordersBody.innerHTML = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No orders found.";

        row.appendChild(cell);
        ordersBody.appendChild(row);

        return;
    }

    data.forEach(order => {
        const row = document.createElement("tr");

        const values = [
            order.id.slice(0, 8),
            order.patients?.name || "Unknown",
            order.diagnostic_tests?.test_name || "Unknown",
            order.priority,
            order.status,
            new Date(order.created_at).toLocaleDateString("en-IN")
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        ordersBody.appendChild(row);
    });
}

// Initialize page
async function initialize() {
    await Promise.all([
        loadPatients(),
        loadTests()
    ]);

    await loadOrders();
}

initialize();
