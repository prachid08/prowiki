# Sales Data API

REST API for sales data management and analytics.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the API:
```bash
python main.py
```

The API will be available at `http://localhost:8000`

## Endpoints

- `GET /` - Health check
- `GET /api/sales/data` - Raw sales data with filtering
- `GET /api/sales/metrics` - Overall sales metrics
- `GET /api/sales/reps` - Sales rep performance
- `GET /api/sales/customers` - Customer analysis
- `GET /api/sales/products` - Product performance
- `GET /api/sales/states` - State breakdown

## Parameters

Most endpoints accept:
- `start_date` (YYYY-MM-DD) - Filter data from this date
- Additional filters available on `/api/sales/data` endpoint

## Documentation

Visit `http://localhost:8000/docs` for interactive API documentation.