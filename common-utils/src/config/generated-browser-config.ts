/**
 * AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
 * Generated from: common-utils/config/multi-source-streams.yaml
 * Generated at: 2025-08-16T23:31:52.618Z
 */

import { MultiSourceConfig, DataSourceName } from '../interfaces/MultiSourceConfig';

export const GENERATED_BROWSER_CONFIG: MultiSourceConfig = {
  streams: {
    UNH: {
      name: "UnitedHealth Group",
      sector: "Healthcare",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    MDB: {
      name: "MongoDB",
      sector: "Technology",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    MRVL: {
      name: "Marvell Technology",
      sector: "Semiconductors",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    SNOW: {
      name: "Snowflake",
      sector: "Cloud/Data",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    AAPL: {
      name: "Apple Inc.",
      sector: "Technology",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    TSLA: {
      name: "Tesla Inc.",
      sector: "Automotive",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    },
    NVDA: {
      name: "NVIDIA Corporation",
      sector: "Semiconductors",
      sources: [
        { name: DataSourceName.BENZINGA },
        { name: DataSourceName.ALPHA_VANTAGE }
      ]
    }
  }
};
