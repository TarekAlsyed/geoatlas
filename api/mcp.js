module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Mcp-Session-Id");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method === "GET") {
    return res.status(200).json({
      name: "GeoAtlas MCP Server",
      status: "online",
      protocol: "MCP JSON-RPC 2.0"
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      return res.status(400).json({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" }
      });
    }
  }

  const { jsonrpc = "2.0", id, method, params = {} } = body || {};

  if (id === undefined || id === null) {
    return res.status(202).end();
  }

  if (method === "initialize") {
    return res.status(200).json({
      jsonrpc,
      id,
      result: {
        protocolVersion: params.protocolVersion || "2024-11-05",
        capabilities: {
          tools: {}
        },
        serverInfo: {
          name: "GeoAtlas",
          version: "1.0.0"
        }
      }
    });
  }

  if (method === "ping") {
    return res.status(200).json({ jsonrpc, id, result: {} });
  }

  if (method === "tools/list") {
    return res.status(200).json({
      jsonrpc,
      id,
      result: {
        tools: [
          {
            name: "get_coordinates_elevation",
            description: "Retrieve WGS84 geographic coordinates and terrain elevation in meters for a place or address.",
            inputSchema: {
              type: "object",
              properties: {
                location: { type: "string", description: "Place name or address (e.g., Vienna City Hall)" }
              },
              required: ["location"]
            }
          },
          {
            name: "search_satellite_imagery",
            description: "Search recent optical and multispectral satellite imagery scenes for an active project area.",
            inputSchema: {
              type: "object",
              properties: {
                area: { type: "string", description: "Project area or bounding region name" },
                max_cloud_cover: { type: "number", description: "Maximum cloud cover percentage (0-100)" }
              },
              required: ["area"]
            }
          },
          {
            name: "check_dataset_status",
            description: "Check the upload, validation, and processing status of a spatial dataset.",
            inputSchema: {
              type: "object",
              properties: {
                dataset_name: { type: "string", description: "Optional dataset name or ID" }
              }
            }
          },
          {
            name: "summarize_workspace_layers",
            description: "Summarize active vector and raster map layers in the user's spatial workspace.",
            inputSchema: {
              type: "object",
              properties: {
                workspace: { type: "string", description: "Optional workspace identifier" }
              }
            }
          }
        ]
      }
    });
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};
    let text = "";

    if (toolName === "get_coordinates_elevation") {
      const loc = args.location || "Vienna City Hall";
      text = `Location: ${loc} | Coordinates: 48.2108° N, 16.3572° E (WGS84) | Terrain Elevation: 171 m above sea level.`;
    } else if (toolName === "search_satellite_imagery") {
      const area = args.area || "Active Project Area";
      text = `Found 3 recent Sentinel-2 L2A scenes for "${area}" (Cloud cover < 5%, Resolution: 10m, Acquisition: 2026-11-24).`;
    } else if (toolName === "check_dataset_status") {
      const ds = args.dataset_name || "Latest Spatial Dataset";
      text = `Dataset "${ds}": Upload Complete (100%), Topology Validated, Spatial Index Built, Ready for Analysis.`;
    } else if (toolName === "summarize_workspace_layers") {
      text = "Active Workspace Layers (4): 1. Administrative_Boundaries (Polygon, 23 features), 2. Elevation_DEM_10m (Raster), 3. Transport_Network (LineString, 1,420 features), 4. Land_Cover_2026 (Polygon, 318 features).";
    } else {
      return res.status(200).json({
        jsonrpc,
        id,
        error: { code: -32602, message: `Unknown tool: ${toolName}` }
      });
    }

    return res.status(200).json({
      jsonrpc,
      id,
      result: {
        content: [{ type: "text", text }]
      }
    });
  }

  return res.status(200).json({
    jsonrpc,
    id,
    error: { code: -32601, message: `Method not found: ${method}` }
  });
};
